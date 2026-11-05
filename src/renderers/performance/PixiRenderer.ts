/**
 * Performance renderer using PixiJS (WebGL).
 *
 * IMPORTANT: This file uses pixi.js via a stored dynamic-import reference.
 * pixi.js is never imported at module level — it is lazy-loaded in init().
 *
 * Marks are pixi v8 `Particle`s in a single `ParticleContainer`. Particles are
 * pooled and never created per frame. Only particle x/y, scaleX/scaleY,
 * rotation and the packed `color` (tint + alpha) change per frame. Particles
 * have no `visible` flag, so a hidden mark is written as `color = 0` (alpha 0).
 */

// Type-only import — erased at build time, so pixi.js stays out of the main bundle.
import type {
  Particle as PixiParticle,
  ParticleContainer as PixiParticleContainer,
  Texture as PixiTexture,
} from 'pixi.js';
import type { Cell } from '../../core/grid';
import { drawMark, type MarkType, type DashOptions, type MarkGeometry } from '../../core/marks';
import {
  resolveSize,
  resolveMapping,
  type SizeMode,
  type SizeConfig,
  type DashMode,
  type DashMappingConfig,
} from '../../core/size';
import { applyEasing, type AnimationType, type EasingType } from '../../core/motion';
import { resolveColor } from '../../core/color';
import type { ColorMappingMode, GradientStop } from '../../store/slices/color';
import type { FieldType } from '../../core/field';
import type { MarkGeometryConfig } from '../../store/slices/geometry';
import { computeRepeat, type RepeatConfig, type RepeatInstance } from '../../core/repeat';
import { computeTransform, type TransformConfig } from '../../core/transform';
import type { ConnectionStyle, BlobConfig, MergeConfig } from '../../store/slices/network';
import type { TextOverlayConfig } from '../../store/slices/text';

const TWO_PI = Math.PI * 2;
const DEG2RAD = Math.PI / 180;

// Module-level scratch — zero allocation per call
const _scratchDash: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };
const _scratchGeom: MarkGeometry = {
  base_scale: 1, width: 1, height: 1, length: 0.6,
  thickness: 2, aspect_ratio: 1, head_size: 1, tail_size: 0,
};

// Pre-allocated repeat instance pool — zero allocation in rAF
const MAX_REPEAT = 24;
const _instancePool: RepeatInstance[] = Array.from({ length: MAX_REPEAT }, () => ({
  x: 0, y: 0, rotation: 0, scale: 1, opacity: 1,
  color: '#ffffff', length: 0.6, thickness: 2, colorOffset: 0,
}));

// ── Colour packing (zero allocation) ──────────────────────────────────────────
// Particle.color is 0xAABBGGRR: tint in BGR order with alpha in the top byte.

function hexNibble(c: number): number {
  if (c >= 48 && c <= 57) return c - 48;   // 0-9
  c |= 32;                                 // fold to lower case
  if (c >= 97 && c <= 102) return c - 87;  // a-f
  return 0;
}

/** Parse '#rrggbb' or '#rgb' to 0xBBGGRR without allocating strings. */
function hexToBgr(hex: string): number {
  const start = hex.charCodeAt(0) === 35 ? 1 : 0; // skip '#'
  const digits = hex.length - start;
  if (digits === 6) {
    const r = (hexNibble(hex.charCodeAt(start))     << 4) | hexNibble(hex.charCodeAt(start + 1));
    const g = (hexNibble(hex.charCodeAt(start + 2)) << 4) | hexNibble(hex.charCodeAt(start + 3));
    const b = (hexNibble(hex.charCodeAt(start + 4)) << 4) | hexNibble(hex.charCodeAt(start + 5));
    return (b << 16) | (g << 8) | r;
  }
  if (digits === 3) {
    const r = hexNibble(hex.charCodeAt(start))     * 17;
    const g = hexNibble(hex.charCodeAt(start + 1)) * 17;
    const b = hexNibble(hex.charCodeAt(start + 2)) * 17;
    return (b << 16) | (g << 8) | r;
  }
  return 0xffffff;
}

function packColor(bgr: number, alpha: number): number {
  const a = alpha <= 0 ? 0 : alpha >= 1 ? 255 : (alpha * 255) | 0;
  return bgr + (a << 24);
}

/** Same keys with identical values. for…in over a fixed-shape object does not allocate. */
function shallowEqual(a: object, b: object): boolean {
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  for (const k in ra) if (ra[k] !== rb[k]) return false;
  for (const k in rb) if (!(k in ra)) return false;
  return true;
}

// ── Frame state passed from CanvasPanel each rAF tick ─────────────────────────

export interface PixiFrameState {
  activeCells: Record<string, boolean>;
  cellSize: number;
  rowGap: number;
  colGap: number;
  markType: MarkType;
  rotation: number;
  opacity: number;
  markOptions: DashOptions;
  sizeMode: SizeMode;
  sizeConfig: SizeConfig;
  dashLengthMode: DashMode;
  dashLengthConfig: DashMappingConfig;
  dashThicknessMode: DashMode;
  dashThicknessConfig: DashMappingConfig;
  isPlaying: boolean;
  duration: number;
  animationType: AnimationType;
  amplitude: number;
  easing: EasingType;
  backgroundColor: string;
  colorMode: ColorMappingMode;
  primaryColor: string;
  gradient: GradientStop[];
  paletteStops: string[];
  fieldType: FieldType;
  markGeometryConfig: MarkGeometryConfig;
  repeatConfig: RepeatConfig;
  transformConfig: TransformConfig;
  noiseValues: Float32Array;
  originX: number;
  originY: number;
  cellColors: Record<string, string>;
  connectionPairs: Array<[Cell, Cell]>;
  connectionStyle: ConnectionStyle;
  connectionAwareRotation: boolean;
  cellConnectionAngles: Record<string, number>;
  blobConfig?: BlobConfig;
  mergeConfig?: MergeConfig;
  mergeGroups?: string[][];
  mergedCellIds?: ReadonlySet<string>;
  cellsById?: Record<string, Cell>;
  rows: number;
  cols: number;
  textOverlayConfig?: TextOverlayConfig;
}

// ── PixiRenderer class ────────────────────────────────────────────────────────

export class PixiRenderer {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private PIXI: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private app: any = null;
  /** Grow-only pool. `particleContainer.particleChildren` holds the first N in use. */
  private particles: PixiParticle[] = [];
  private particleContainer: PixiParticleContainer | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private connectionGfx: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private currentTexture: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private textureCache = new Map<string, any>();
  /**
   * Mark textures replaced by a mark-key change, freed only after a render has
   * rebound the particle shader to the new texture. In pixi v8, destroying a
   * TextureSource that a live BindGroup still holds destroys that BindGroup
   * (BindGroup.onResourceChange), which permanently breaks the particle shader.
   */
  private retiredTextures: PixiTexture[] = [];
  private lastMarkKey = '';
  private lastCellCount = 0;
  // Blob layer (metaball compositor)
  private blobCirclesCanvas: HTMLCanvasElement | null = null;
  private blobCirclesCtx: CanvasRenderingContext2D | null = null;
  private blobResultCanvas: HTMLCanvasElement | null = null;
  private blobResultCtx: CanvasRenderingContext2D | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private blobTexture: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private blobSprite: any = null;
  // Text overlay
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private textSprite: any = null;
  private textOverlayKey: string = '';
  // Static-frame optimisation — the previous updateFrame inputs, compared by
  // identity. The store is immutable and CanvasPanel replaces (never mutates)
  // its derived arrays, so any changed setting arrives as a new value.
  private prevState: PixiFrameState | null = null;
  private prevCells: Cell[] | null = null;
  private prevFieldValues: Float32Array | null = null;
  private prevDelayValues: Float32Array | null = null;
  private prevElapsed = -1;
  private prevOffsetX = NaN;
  private prevOffsetY = NaN;
  private prevSvScale = NaN;
  private prevSvOffsetX = NaN;
  private prevSvOffsetY = NaN;
  // One-entry hex → BGR cache: solid/palette modes repeat the same colour string
  private lastHex = '';
  private lastBgr = 0xffffff;

  // ── init ──────────────────────────────────────────────────────────────────

  async init(host: HTMLElement, width: number, height: number): Promise<void> {
    this.PIXI = await import('pixi.js');

    this.app = new this.PIXI.Application();
    await this.app.init({
      width:  Math.max(1, width),
      height: Math.max(1, height),
      background: '#000000',
      antialias:  true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
      autoStart:   false,
      preference:  'webgl',
    });

    // Connection graphics layer — rendered below marks
    this.connectionGfx = new this.PIXI.Graphics();
    this.connectionGfx.zIndex = 0;
    this.app.stage.addChild(this.connectionGfx);

    // ParticleContainer for marks — one GPU batch for all particles.
    // vertex = scaleX/scaleY (+ anchor/texture size), color = tint + alpha.
    // uvs stay static: they change only on texture swap, which calls update().
    const pc: PixiParticleContainer = new this.PIXI.ParticleContainer({
      dynamicProperties: {
        vertex: true, position: true, rotation: true, uvs: false, color: true,
      },
    });
    pc.zIndex = 1;
    this.particleContainer = pc;
    this.app.stage.sortableChildren = true;
    this.app.stage.addChild(pc);

    const canvas = this.app.canvas as HTMLCanvasElement;
    canvas.style.position = 'absolute';
    canvas.style.inset    = '0';
    canvas.style.width    = '100%';
    canvas.style.height   = '100%';
    host.appendChild(canvas);

    // Blob layer — two canvases: circles (no filter), result (filter applied)
    this.blobCirclesCanvas = document.createElement('canvas');
    this.blobCirclesCanvas.width  = Math.max(1, width);
    this.blobCirclesCanvas.height = Math.max(1, height);
    this.blobCirclesCtx = this.blobCirclesCanvas.getContext('2d');

    this.blobResultCanvas = document.createElement('canvas');
    this.blobResultCanvas.width  = Math.max(1, width);
    this.blobResultCanvas.height = Math.max(1, height);
    this.blobResultCtx = this.blobResultCanvas.getContext('2d');

    this.blobTexture = this.PIXI.Texture.from(this.blobResultCanvas);
    this.blobSprite  = new this.PIXI.Sprite(this.blobTexture);
    this.blobSprite.zIndex  = 999;
    this.blobSprite.visible = false;
    this.app.stage.addChild(this.blobSprite);
  }

  // ── resize ────────────────────────────────────────────────────────────────

  resize(width: number, height: number): void {
    if (!this.app) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.app.renderer.resize(w, h);
    this.prevState = null; // force a full update: the blob layer is drawn in screen space
    if (this.blobCirclesCanvas) {
      this.blobCirclesCanvas.width  = w;
      this.blobCirclesCanvas.height = h;
    }
    if (this.blobResultCanvas && this.PIXI) {
      this.blobResultCanvas.width  = w;
      this.blobResultCanvas.height = h;
      if (this.blobTexture) {
        try { (this.blobTexture as { destroy: (v: boolean) => void }).destroy(true); } catch (_) {}
      }
      this.blobTexture = this.PIXI.Texture.from(this.blobResultCanvas);
      if (this.blobSprite) (this.blobSprite as { texture: unknown }).texture = this.blobTexture;
    }
  }

  // ── particle pool ────────────────────────────────────────────────────────

  /**
   * Grow the pool to `count` and make exactly the first `count` particles the
   * container's children, so surplus pooled particles cost nothing to draw.
   * Runs only when the particle count changes, never in the steady state.
   */
  private ensureParticles(count: number, texture: PixiTexture): void {
    const pc = this.particleContainer;
    if (!this.PIXI || !pc) return;

    while (this.particles.length < count) {
      this.particles.push(new this.PIXI.Particle({
        texture, anchorX: 0.5, anchorY: 0.5, alpha: 0,
      }));
    }
    const children = pc.particleChildren;
    children.length = count;
    for (let i = 0; i < count; i++) children[i] = this.particles[i]!;
    pc.update(); // re-upload static attributes (uvs) for the new set
  }

  // ── texture cache ─────────────────────────────────────────────────────────

  /**
   * Build or retrieve a cached texture for the current mark config.
   * Mark drawn in white at rotation=0; sprites are tinted + rotated individually.
   * markKey includes geometry fields that affect the baked texture shape.
   */
  private getTexture(state: PixiFrameState): unknown {
    if (!this.PIXI) return null;

    const g = state.markGeometryConfig;
    const markKey = [
      state.markType, state.cellSize,
      state.markOptions.cap,
      g.width, g.height, g.length, g.thickness,
      g.aspect_ratio, g.head_size, g.tail_size,
    ].join('|');

    if (markKey === this.lastMarkKey && this.textureCache.has(markKey)) {
      return this.textureCache.get(markKey);
    }

    if (markKey !== this.lastMarkKey) {
      // Not destroyed here: the particle shader may still be bound to them
      for (const tex of this.textureCache.values()) this.retiredTextures.push(tex);
      this.textureCache.clear();
      this.lastMarkKey = markKey;
      this.currentTexture = null;
    }

    const cs    = state.cellSize;
    const inset = 1;
    const s     = Math.max(1, cs - inset * 2);

    const oc  = document.createElement('canvas');
    oc.width  = cs;
    oc.height = cs;
    const ctx = oc.getContext('2d')!;

    // Build scratch geometry for texture draw (base_scale = s, no animation)
    _scratchGeom.base_scale   = s;
    _scratchGeom.width        = g.width;
    _scratchGeom.height       = g.height;
    _scratchGeom.length       = g.length;
    _scratchGeom.thickness    = g.thickness;
    _scratchGeom.aspect_ratio = g.aspect_ratio;
    _scratchGeom.head_size    = g.head_size;
    _scratchGeom.tail_size    = g.tail_size;
    _scratchGeom.cap_mode     = g.cap_mode;
    _scratchDash.cap          = state.markOptions.cap;

    drawMark(ctx, state.markType, cs / 2, cs / 2, _scratchGeom, 0, 1, _scratchDash, '#ffffff');

    const texture = this.PIXI.Texture.from(oc);
    this.textureCache.set(markKey, texture);
    return texture;
  }

  // ── updateFrame ───────────────────────────────────────────────────────────

  updateFrame(
    cells: Cell[],
    fieldValues: Float32Array,
    delayValues: Float32Array,
    elapsed: number,
    state: PixiFrameState,
    offsetX: number,
    offsetY: number,
    svScale: number,
    svOffsetX: number,
    svOffsetY: number,
  ): void {
    const pc = this.particleContainer;
    if (!this.PIXI || !this.app || !pc) return;

    const n = cells.length;
    const repeatMode = state.repeatConfig.mode;
    const repeatCount = repeatMode === 'none' ? 1 : Math.min(state.repeatConfig.count, MAX_REPEAT);
    const totalSprites = n * repeatCount;

    // Texture first: new particles are created with it
    const texture = this.getTexture(state) as PixiTexture | null;
    if (!texture) return;

    if (totalSprites !== this.lastCellCount) {
      this.ensureParticles(totalSprites, texture);
      this.lastCellCount = totalSprites;
      this.prevState = null; // force a full update for the new particle set
    }
    const particles = this.particles;

    // ── Static-frame early exit ───────────────────────────────────────────────
    // When paused and no input changed (settings, derived arrays, grid offset or
    // zoom/pan), skip the O(n) particle update and just re-render the
    // already-correct stage. This drops CPU cost near-zero for large static grids.
    const unchanged = this.inputsUnchanged(
      state, cells, fieldValues, delayValues, elapsed,
      offsetX, offsetY, svScale, svOffsetX, svOffsetY,
    );
    if (!state.isPlaying && unchanged) {
      this.renderStage();
      return;
    }

    if (texture !== this.currentTexture) {
      for (let i = 0; i < particles.length; i++) particles[i]!.texture = texture;
      // The container binds one shared texture; it only auto-assigns it once
      pc.texture = texture;
      pc.update(); // uvs are static — re-upload for the new texture
      this.currentTexture = texture;
    }

    this.app.stage.scale.set(svScale);
    this.app.stage.position.set(svOffsetX, svOffsetY);
    this.app.renderer.background.color = state.backgroundColor;

    // ── Draw connection lines via PIXI.Graphics ────────────────────────────
    if (this.connectionGfx) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gfx = this.connectionGfx as any;
      gfx.clear();
      const pairs = state.connectionPairs;
      if (pairs.length > 0) {
        const cs  = state.connectionStyle;
        const clr = parseInt(cs.color.replace('#', ''), 16);
        const strideX = state.cellSize + state.colGap;
        const strideY = state.cellSize + state.rowGap;
        const half    = state.cellSize / 2;

        for (let pi = 0; pi < pairs.length; pi++) {
          const pair = pairs[pi];
          if (!pair) continue;
          const [a, b] = pair;
          const ax = offsetX + a.col * strideX + half;
          const ay = offsetY + a.row * strideY + half;
          const bx = offsetX + b.col * strideX + half;
          const by = offsetY + b.row * strideY + half;

          if (cs.arrow) {
            const dx = bx - ax;
            const dy = by - ay;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len < 2) continue;
            const ux = dx / len;
            const uy = dy / len;
            const headLen = Math.min(10, len * 0.25);
            const sx = ax + ux * (len - headLen);
            const sy = ay + uy * (len - headLen);
            const px = -uy * headLen * 0.4;
            const py =  ux * headLen * 0.4;
            gfx.moveTo(ax, ay);
            gfx.lineTo(sx, sy);
            gfx.stroke({ color: clr, alpha: cs.opacity, width: cs.thickness });
            gfx.poly([bx, by, sx + px, sy + py, sx - px, sy - py]);
            gfx.fill({ color: clr, alpha: cs.opacity });
          } else {
            gfx.moveTo(ax, ay);
            gfx.lineTo(bx, by);
            gfx.stroke({ color: clr, alpha: cs.opacity, width: cs.thickness });
          }
        }
      }
    }

    // ── Blob layer ─────────────────────────────────────────────────────────
    const blobEnabled = !!(
      state.blobConfig?.enabled &&
      this.blobCirclesCanvas && this.blobCirclesCtx &&
      this.blobResultCanvas  && this.blobResultCtx  &&
      this.blobTexture && this.blobSprite
    );

    if (blobEnabled) {
      // Hide all mark particles — blob replaces marks
      for (let si = 0; si < particles.length; si++) particles[si]!.color = 0;
      const blob    = state.blobConfig!;
      const canvasW = this.blobCirclesCanvas!.width;
      const canvasH = this.blobCirclesCanvas!.height;
      const strideX = state.cellSize + state.colGap;
      const strideY = state.cellSize + state.rowGap;
      const screenRadius = Math.max(1, state.cellSize * svScale * blob.blobRadius);
      const blurPx       = Math.max(0.5, state.cellSize * svScale * blob.blurAmount * 0.5);

      this.blobCirclesCtx!.clearRect(0, 0, canvasW, canvasH);
      this.blobCirclesCtx!.fillStyle = blob.color;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (!cell || !state.activeCells[cell.id]) continue;
        const worldX = offsetX + cell.col * strideX + state.cellSize / 2;
        const worldY = offsetY + cell.row * strideY + state.cellSize / 2;
        const sX = svOffsetX + worldX * svScale;
        const sY = svOffsetY + worldY * svScale;
        this.blobCirclesCtx!.beginPath();
        this.blobCirclesCtx!.arc(sX, sY, screenRadius, 0, TWO_PI);
        this.blobCirclesCtx!.fill();
      }

      this.blobResultCtx!.clearRect(0, 0, canvasW, canvasH);
      this.blobResultCtx!.save();
      this.blobResultCtx!.filter = `blur(${blurPx.toFixed(2)}px) contrast(20)`;
      this.blobResultCtx!.drawImage(this.blobCirclesCanvas!, 0, 0);
      this.blobResultCtx!.restore();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobTexture as any).update();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).position.set(-svOffsetX / svScale, -svOffsetY / svScale);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).scale.set(1 / svScale);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).visible = true;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (this.blobSprite) (this.blobSprite as any).visible = false;
    }

    // ── Merge layer ────────────────────────────────────────────────────────
    const mergeEnabled = !!(
      state.mergeConfig?.enabled &&
      state.mergeGroups && state.mergeGroups.length > 0 &&
      this.blobCirclesCanvas && this.blobCirclesCtx &&
      this.blobResultCanvas  && this.blobResultCtx  &&
      this.blobTexture && this.blobSprite &&
      !blobEnabled  // blob mode takes priority
    );

    if (mergeEnabled) {
      // Hide mark particles for connected cells only
      for (let si = 0; si < particles.length; si++) {
        const cell = cells[si];
        if (cell && state.mergedCellIds?.has(cell.id)) particles[si]!.color = 0;
      }
      const merge   = state.mergeConfig!;
      const canvasW = this.blobCirclesCanvas!.width;
      const canvasH = this.blobCirclesCanvas!.height;
      const strideX2 = state.cellSize + state.colGap;
      const strideY2 = state.cellSize + state.rowGap;
      const screenRadius2 = Math.max(1, state.cellSize * svScale * merge.blobRadius);
      const blurPx2       = Math.max(0.5, state.cellSize * svScale * merge.blurAmount * 0.5);

      // Draw all connected cells in one pass (simpler; groups may blend if close)
      this.blobCirclesCtx!.clearRect(0, 0, canvasW, canvasH);
      this.blobCirclesCtx!.fillStyle = merge.color;
      const allGroups = state.mergeGroups!;
      const cById = state.cellsById ?? {};
      for (let gi = 0; gi < allGroups.length; gi++) {
        const group = allGroups[gi]!;
        for (let ci = 0; ci < group.length; ci++) {
          const cell = cById[group[ci]!];
          if (!cell || !state.activeCells[cell.id]) continue;
          const worldX = offsetX + cell.col * strideX2 + state.cellSize / 2;
          const worldY = offsetY + cell.row * strideY2 + state.cellSize / 2;
          const sX = svOffsetX + worldX * svScale;
          const sY = svOffsetY + worldY * svScale;
          this.blobCirclesCtx!.beginPath();
          this.blobCirclesCtx!.arc(sX, sY, screenRadius2, 0, TWO_PI);
          this.blobCirclesCtx!.fill();
        }
      }

      this.blobResultCtx!.clearRect(0, 0, canvasW, canvasH);
      this.blobResultCtx!.save();
      this.blobResultCtx!.filter = `blur(${blurPx2.toFixed(2)}px) contrast(20)`;
      this.blobResultCtx!.drawImage(this.blobCirclesCanvas!, 0, 0);
      this.blobResultCtx!.restore();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobTexture as any).update();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).position.set(-svOffsetX / svScale, -svOffsetY / svScale);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).scale.set(1 / svScale);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.blobSprite as any).visible = true;
    } else if (!blobEnabled) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (this.blobSprite) (this.blobSprite as any).visible = false;
    }

    const inset        = 1;
    const drawableSize = Math.max(1, state.cellSize - inset * 2);

    const animate      = state.isPlaying && state.animationType !== 'none';
    const safeDuration = state.duration > 0 ? state.duration : 1;
    const isFlowNoise  = state.fieldType === 'flow-noise';
    const g            = state.markGeometryConfig;

    if (!blobEnabled) for (let i = 0; i < n; i++) {
      const cell = cells[i]!;

      if (!state.activeCells[cell.id]) {
        const base = i * repeatCount;
        for (let j = 0; j < repeatCount; j++) particles[base + j]!.color = 0;
        continue;
      }

      const fieldVal = i < fieldValues.length ? (fieldValues[i] ?? 0) : 0;
      const cx = offsetX + cell.col * (state.cellSize + state.colGap) + state.cellSize / 2;
      const cy = offsetY + cell.row * (state.cellSize + state.rowGap) + state.cellSize / 2;

      // base_scale (in px, then normalize by cellSize for sprite scale)
      const resolvedBase = Math.max(1, resolveSize(state.sizeMode, state.sizeConfig, fieldVal, 1.0) * drawableSize);
      const baseScale = resolvedBase / state.cellSize;

      // Resolved length (used in computeRepeat pool)
      const resolvedLength = resolveMapping(state.dashLengthMode, g.length, state.dashLengthConfig, fieldVal);

      // Rotation: connectionAware > flow-noise > global rotation
      const connAngle = state.connectionAwareRotation ? state.cellConnectionAngles[cell.id] : undefined;
      const cellRotDeg = connAngle !== undefined
        ? connAngle
        : (isFlowNoise ? fieldVal * 360 : state.rotation);
      const resolvedColor = resolveColor(state.colorMode, fieldVal, state.primaryColor, state.gradient, state.paletteStops);
      const cellColor = state.cellColors[cell.id] ?? resolvedColor;

      let drawScale = baseScale;
      let drawAlpha = state.opacity;

      if (animate) {
        const delay    = i < delayValues.length ? (delayValues[i] ?? 0) : 0;
        const rawPhase = elapsed / safeDuration - delay;
        const phase    = ((rawPhase % 1) + 1) % 1;
        const t        = applyEasing(phase, state.easing);

        let scaleMult   = 1;
        let opacityMult = 1;

        switch (state.animationType) {
          case 'pulse':
            scaleMult = 1 + state.amplitude * Math.sin(t * TWO_PI) * 0.5;
            break;
          case 'wave':
            scaleMult = 1 + state.amplitude * (t < 0.5 ? t * 2 - 0.5 : 1.5 - t * 2) * 0.5;
            break;
          case 'ripple':
            scaleMult = 1 + state.amplitude * Math.sin(t * TWO_PI * 2) * Math.exp(-3 * t) * 0.5;
            break;
          case 'sweep':
            scaleMult = t < 0.5 ? 1 + state.amplitude * 0.5 : 1 - state.amplitude * 0.4;
            break;
          case 'glow':
            scaleMult   = 1;
            opacityMult = 0.15 + 0.85 * Math.sin(t * Math.PI);
            break;
          case 'spiral':
            scaleMult = 1 + state.amplitude * Math.sin(t * TWO_PI) * 0.5;
            break;
          default:
            break;
        }

        scaleMult = Math.max(0.05, Math.min(2.0, scaleMult));
        drawScale = Math.max(0.001, baseScale * scaleMult);
        drawAlpha = Math.max(0, Math.min(1, state.opacity * opacityMult));
      }

      // ── Repeat + Transform ────────────────────────────────────────────────
      const noiseVal = i < state.noiseValues.length ? (state.noiseValues[i] ?? 0) : 0;
      // Pass scale as px value — computeRepeat stores it in inst.scale; we normalise back when assigning to sprite
      const instCount = computeRepeat(
        cx, cy, state.repeatConfig, _instancePool,
        cellRotDeg, drawScale * state.cellSize, drawAlpha, cellColor,
        resolvedLength, g.thickness,
      );
      for (let j = 0; j < instCount; j++) {
        const inst = _instancePool[j]!;
        computeTransform(inst, j, instCount, cell.nx, cell.ny, fieldVal, noiseVal, state.originX, state.originY, state.transformConfig);
        const p = particles[i * repeatCount + j]!;
        p.x = inst.x;
        p.y = inst.y;
        p.rotation = inst.rotation * DEG2RAD;
        const sc = Math.max(0.001, inst.scale / state.cellSize);
        p.scaleX = sc;
        p.scaleY = sc;
        let drawColor = inst.color;
        if (inst.colorOffset !== 0) {
          drawColor = resolveColor(state.colorMode, Math.max(0, Math.min(1, fieldVal + inst.colorOffset)), state.primaryColor, state.gradient, state.paletteStops);
        }
        if (drawColor !== this.lastHex) {
          this.lastHex = drawColor;
          this.lastBgr = hexToBgr(drawColor);
        }
        p.color = packColor(this.lastBgr, inst.opacity);
      }
      // Hide unused repeat slots for this cell
      for (let j = instCount; j < repeatCount; j++) particles[i * repeatCount + j]!.color = 0;
    }

    // ── Text overlay ──────────────────────────────────────────────────────────
    const tov = state.textOverlayConfig;
    if (tov?.visible && tov.content.trim()) {
      const tovKey = `${tov.content}|${tov.font}|${tov.weight}|${tov.fontSize}|${tov.color}|${tov.alignment}`;
      if (tovKey !== this.textOverlayKey || !this.textSprite) {
        if (this.textSprite) {
          try { this.app.stage.removeChild(this.textSprite as never); } catch (_) {}
          try { (this.textSprite as { destroy: () => void }).destroy(); } catch (_) {}
          this.textSprite = null;
        }
        const style = new this.PIXI.TextStyle({
          fontFamily: tov.font,
          fontWeight: String(tov.weight),
          fontSize: tov.fontSize,
          fill: tov.color,
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.textSprite = new (this.PIXI as any).Text(tov.content, style);
        (this.textSprite as any).zIndex = 1000;
        const anchorX = tov.alignment === 'center' ? 0.5 : tov.alignment === 'right' ? 1 : 0;
        (this.textSprite as any).anchor.set(anchorX, 0);
        this.app.stage.addChild(this.textSprite as never);
        this.textOverlayKey = tovKey;
      }
      const tStrideX = state.cellSize + state.colGap;
      const tStrideY = state.cellSize + state.rowGap;
      const tGridW = state.cols * tStrideX - state.colGap;
      const tGridH = state.rows * tStrideY - state.rowGap;
      (this.textSprite as any).position.set(
        offsetX + tov.positionX * tGridW,
        offsetY + tov.positionY * tGridH,
      );
      (this.textSprite as any).alpha   = tov.opacity;
      (this.textSprite as any).visible = true;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (this.textSprite) (this.textSprite as any).visible = false;
    }

    this.renderStage();
  }

  /**
   * True when every updateFrame input matches the previous call, so the
   * particles already hold this frame. Always records the inputs for next time.
   */
  private inputsUnchanged(
    state: PixiFrameState,
    cells: Cell[],
    fieldValues: Float32Array,
    delayValues: Float32Array,
    elapsed: number,
    offsetX: number,
    offsetY: number,
    svScale: number,
    svOffsetX: number,
    svOffsetY: number,
  ): boolean {
    const prev = this.prevState;
    const unchanged =
      prev !== null &&
      cells === this.prevCells &&
      fieldValues === this.prevFieldValues &&
      delayValues === this.prevDelayValues &&
      elapsed === this.prevElapsed &&
      offsetX === this.prevOffsetX &&
      offsetY === this.prevOffsetY &&
      svScale === this.prevSvScale &&
      svOffsetX === this.prevSvOffsetX &&
      svOffsetY === this.prevSvOffsetY &&
      shallowEqual(state, prev);

    this.prevState       = state;
    this.prevCells       = cells;
    this.prevFieldValues = fieldValues;
    this.prevDelayValues = delayValues;
    this.prevElapsed     = elapsed;
    this.prevOffsetX     = offsetX;
    this.prevOffsetY     = offsetY;
    this.prevSvScale     = svScale;
    this.prevSvOffsetX   = svOffsetX;
    this.prevSvOffsetY   = svOffsetY;
    return unchanged;
  }

  /** Render, then free textures retired by a mark-key change. */
  private renderStage(): void {
    this.app.renderer.render({ container: this.app.stage });

    // The particle pipe rebinds its shader's texture only when it draws, i.e.
    // when the container has particles. Until then the old texture stays bound.
    const retired = this.retiredTextures;
    if (retired.length === 0 || !this.particleContainer?.particleChildren.length) return;
    for (let i = 0; i < retired.length; i++) {
      try { retired[i]!.destroy(true); } catch (_) {}
    }
    retired.length = 0;
  }

  // ── destroy ───────────────────────────────────────────────────────────────

  destroy(): void {
    for (const tex of this.textureCache.values()) {
      try { tex.destroy(true); } catch (_) {}
    }
    this.textureCache.clear();
    for (const tex of this.retiredTextures) {
      try { tex.destroy(true); } catch (_) {}
    }
    this.retiredTextures = [];
    this.particles = [];
    this.particleContainer = null;
    this.lastHex = '';
    // Drop references to the last frame's (large) inputs
    this.prevState       = null;
    this.prevCells       = null;
    this.prevFieldValues = null;
    this.prevDelayValues = null;
    this.connectionGfx  = null;
    this.currentTexture = null;
    this.lastMarkKey    = '';
    this.lastCellCount  = 0;
    if (this.blobTexture) {
      try { (this.blobTexture as { destroy: (v: boolean) => void }).destroy(true); } catch (_) {}
      this.blobTexture = null;
    }
    this.blobSprite       = null;
    this.blobCirclesCanvas = null;
    if (this.textSprite) {
      try { (this.textSprite as { destroy: () => void }).destroy(); } catch (_) {}
      this.textSprite = null;
    }
    this.textOverlayKey = '';
    this.blobCirclesCtx   = null;
    this.blobResultCanvas  = null;
    this.blobResultCtx    = null;

    if (this.app) {
      try { this.app.destroy(true, { children: true }); } catch (_) {}
      this.app  = null;
      this.PIXI = null;
    }
  }
}
