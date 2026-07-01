import { useRef, useState } from 'react';
import { useStore } from '../../store';
import { generateTextMask, generateImageMask } from '../../core/mask';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

// ── Types ─────────────────────────────────────────────────────────────────

type Tab = 'text' | 'image';
type ApplyMode = 'replace' | 'add' | 'subtract';

// ── Constants ─────────────────────────────────────────────────────────────

const FONTS: { label: string; value: string }[] = [
  { label: 'Sans',    value: 'sans-serif' },
  { label: 'Serif',   value: 'serif' },
  { label: 'Mono',    value: 'monospace' },
  { label: 'Display', value: 'Impact, sans-serif' },
];

// ── Shared primitives ─────────────────────────────────────────────────────

function PillButton({
  active,
  onClick,
  children,
  className = '',
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button
      size="xs"
      variant="outline"
      onClick={onClick}
      className={`capitalize ${active
        ? 'border-white/40 bg-white/15 text-white'
        : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
      } ${className}`}
    >
      {children}
    </Button>
  );
}

// ── Main component ────────────────────────────────────────────────────────

export function MaskControls() {
  const rows = useStore((s) => s.rows);
  const cols = useStore((s) => s.cols);
  const cellSize = useStore((s) => s.cellSize);
  const activateCells  = useStore((s) => s.activateCells);
  const deactivateCells = useStore((s) => s.deactivateCells);
  const clearAll = useStore((s) => s.clearAll);

  const [tab, setTab] = useState<Tab>('text');
  const [applyMode, setApplyMode] = useState<ApplyMode>('replace');

  // Text tab state
  const [text, setText] = useState('');
  const [fontFamily, setFontFamily] = useState('sans-serif');
  const [textThreshold, setTextThreshold] = useState(128);

  // Image tab state
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [imgThreshold, setImgThreshold] = useState(128);
  const [invert, setInvert] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  function applyIds(ids: string[]) {
    if (applyMode === 'replace') {
      clearAll();
      activateCells(ids);
    } else if (applyMode === 'add') {
      activateCells(ids);
    } else {
      deactivateCells(ids);
    }
  }

  function handleApplyText() {
    if (!text.trim()) return;
    const ids = generateTextMask(text, fontFamily, rows, cols, cellSize, textThreshold);
    applyIds(ids);
  }

  function handleApplyImage() {
    if (!imgRef.current) return;
    const ids = generateImageMask(imgRef.current, rows, cols, cellSize, imgThreshold, invert);
    applyIds(ids);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('File must be an image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const src = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setImgSrc(src);
      };
      img.onerror = () => setError('Could not load image.');
      img.src = src;
    };
    reader.onerror = () => setError('Could not read file.');
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-3">

      {/* Tab selector */}
      <div className="flex gap-1">
        {(['text', 'image'] as Tab[]).map((t) => (
          <PillButton key={t} active={tab === t} onClick={() => setTab(t)}>
            {t}
          </PillButton>
        ))}
      </div>

      {/* Apply mode */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Mode</Label>
        <div className="flex gap-1">
          {(['replace', 'add', 'subtract'] as ApplyMode[]).map((m) => (
            <PillButton key={m} active={applyMode === m} onClick={() => setApplyMode(m)}>
              {m}
            </PillButton>
          ))}
        </div>
      </div>

      {/* ── Text tab ── */}
      {tab === 'text' && (
        <div className="space-y-3">
          {/* Text input */}
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Text</Label>
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type here…"
              className="w-full resize-none rounded-md bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/20 px-3 py-2 focus:outline-none focus:border-white/30 focus:ring-1 focus:ring-white/10"
            />
          </div>

          {/* Font */}
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Font</Label>
            <div className="flex flex-wrap gap-1">
              {FONTS.map(({ label, value }) => (
                <PillButton
                  key={value}
                  active={fontFamily === value}
                  onClick={() => setFontFamily(value)}
                >
                  {label}
                </PillButton>
              ))}
            </div>
          </div>

          {/* Threshold */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Threshold</Label>
              <span className="text-xs text-white/40 tabular-nums">{textThreshold}</span>
            </div>
            <input
              type="range" min={0} max={255} step={1}
              value={textThreshold}
              onChange={(e) => setTextThreshold(parseInt(e.target.value, 10))}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Apply */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleApplyText}
            disabled={!text.trim()}
            className="w-full h-8 text-xs text-white/70 bg-white/5 border-white/15 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Apply Text
          </Button>
        </div>
      )}

      {/* ── Image tab ── */}
      {tab === 'image' && (
        <div className="space-y-3">
          {/* File picker */}
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Image</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              className="w-full h-8 text-xs text-white/60 bg-white/5 border-white/10 hover:bg-white/10 hover:text-white/90"
            >
              {imgSrc ? 'Change Image…' : 'Choose Image…'}
            </Button>
          </div>

          {/* Thumbnail preview */}
          {imgSrc && (
            <div className="rounded overflow-hidden border border-white/10 bg-black/40">
              <img
                src={imgSrc}
                alt="Mask preview"
                className="w-full h-20 object-contain"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}

          {/* Threshold */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Threshold</Label>
              <span className="text-xs text-white/40 tabular-nums">{imgThreshold}</span>
            </div>
            <input
              type="range" min={0} max={255} step={1}
              value={imgThreshold}
              onChange={(e) => setImgThreshold(parseInt(e.target.value, 10))}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Invert */}
          <PillButton active={invert} onClick={() => setInvert(!invert)}>
            Invert
          </PillButton>

          {/* Apply */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleApplyImage}
            disabled={!imgSrc}
            className="w-full h-8 text-xs text-white/70 bg-white/5 border-white/15 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Apply Image
          </Button>
        </div>
      )}

    </div>
  );
}
