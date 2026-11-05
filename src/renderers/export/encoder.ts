// Animated export encoder — DYNAMIC IMPORT ONLY.
// This file MUST be loaded exclusively via:
//   const { encode } = await import('@/renderers/export/encoder')
// Never import it at the top of any file. It must never appear in the main bundle.

import type { AnimatedExportConfig } from './AnimatedExportRenderer';

/**
 * Encode an array of frames to WebM, MP4, or GIF.
 * onProgress receives values 0.6..1.0 (encoding phase).
 */
export async function encode(
  frames: HTMLCanvasElement[],
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
): Promise<Blob> {
  if (cfg.animFormat === 'mp4') return encodeMp4(frames, cfg, onProgress);
  if (cfg.animFormat === 'gif') return encodeGif(frames, cfg, onProgress);
  return encodeWebm(frames, cfg, onProgress);
}

// ── WebM via MediaRecorder ────────────────────────────────────────────────────

async function encodeWebm(
  frames: HTMLCanvasElement[],
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
): Promise<Blob> {
  if (frames.length === 0) throw new Error('No frames to encode');

  const canvas = document.createElement('canvas');
  canvas.width  = frames[0]!.width;
  canvas.height = frames[0]!.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D context for encoder canvas');

  const mimeType =
    ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) =>
      MediaRecorder.isTypeSupported(m),
    ) ?? 'video/webm';

  const stream   = canvas.captureStream(cfg.fps);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
  recorder.start();

  const frameDelay = 1000 / cfg.fps;
  const total = frames.length;

  for (let i = 0; i < total; i++) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(frames[i]!, 0, 0);
    onProgress(0.6 + (i / total) * 0.39);
    await new Promise<void>((r) => setTimeout(r, frameDelay));
  }

  recorder.stop();

  return new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => { onProgress(1); resolve(new Blob(chunks, { type: 'video/webm' })); };
    recorder.onerror = (e) => reject(new Error(`MediaRecorder error: ${String(e)}`));
  });
}

// ── MP4 via ffmpeg.wasm ───────────────────────────────────────────────────────
// Uses JPEG frames at q=0.92 instead of PNG: ~5-8× smaller files, much faster
// toBlob calls are parallelised with Promise.all — all frames encode simultaneously.

async function encodeMp4(
  frames: HTMLCanvasElement[],
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
): Promise<Blob> {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { fetchFile, toBlobURL } = await import('@ffmpeg/util');

  const ffmpeg = new FFmpeg();

  // ESM build: ffmpeg's worker is a module worker (dev and production builds alike), where
  // importScripts is unavailable and the core is loaded with import(), which needs a
  // default export. The UMD build has none ("failed to import ffmpeg-core.js").
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  // Download first (can be slow, ~30 MB), then start. If ffmpeg's worker can't start,
  // load() never settles, which left the export at "Encoding 0%" with no error, so the
  // start itself gets a deadline.
  const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
  const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      ffmpeg.load({ coreURL, wasmURL }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('ffmpeg.wasm did not start within 30s')), 30_000);
      }),
    ]);
  } catch (e) {
    ffmpeg.terminate();
    throw e;
  } finally {
    clearTimeout(timer);
  }

  ffmpeg.on('progress', ({ progress }: { progress: number }) => {
    onProgress(0.6 + Math.min(progress, 1) * 0.35);
  });

  // Encode all frames to JPEG concurrently — browser parallelises these
  const jpegBlobs = await Promise.all(
    frames.map((frame, i) => new Promise<Blob>((resolve, reject) => {
      frame.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`frame ${i} toBlob failed`))),
        'image/jpeg',
        0.92, // high quality — libx264 re-encodes from this so no visible loss
      );
    })),
  );

  // Write to ffmpeg virtual FS sequentially (FS is not concurrent-safe)
  for (let i = 0; i < jpegBlobs.length; i++) {
    const name = `frame${String(i).padStart(4, '0')}.jpg`;
    await ffmpeg.writeFile(name, await fetchFile(jpegBlobs[i]!));
  }

  await ffmpeg.exec([
    '-framerate', String(cfg.fps),
    '-i', 'frame%04d.jpg',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    'output.mp4',
  ]);

  const raw = await ffmpeg.readFile('output.mp4') as Uint8Array;
  const data = new Uint8Array(raw);
  onProgress(1);
  return new Blob([data], { type: 'video/mp4' });
}

// ── GIF via gif.js ────────────────────────────────────────────────────────────
// gif.js NeuQuant is O(W×H) — encoding time scales with resolution.
// Keep export width ≤ 800px for fast encoding (recommended in the UI).

async function encodeGif(
  frames: HTMLCanvasElement[],
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
): Promise<Blob> {
  const GIF = (await import('gif.js')).default;

  const gif = new GIF({
    workers: 2,
    quality: 10, // best quality (lower = better in gif.js)
    workerScript: '/gif.worker.js',
    repeat: 0,
  });

  gif.on('progress', (p: number) => {
    onProgress(0.6 + p * 0.4);
  });

  const delayMs = Math.round(1000 / cfg.fps);
  for (const frame of frames) {
    gif.addFrame(frame, { delay: delayMs, copy: true });
  }

  return new Promise<Blob>((resolve, reject) => {
    gif.on('finished', (blob: Blob) => { onProgress(1); resolve(blob); });
    gif.on('error', (err: Error) => reject(err));
    gif.render();
  });
}
