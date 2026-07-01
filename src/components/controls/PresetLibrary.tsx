import { useState } from 'react';
import { useStore } from '../../store';
import type { Preset } from '../../store/slices/preset';
import { generateGrid } from '../../core/grid';
import { computeField } from '../../core/field';
import { renderToCanvas, type ExportConfig } from '../../renderers/export/ExportRenderer';

// ── Thumbnail capture ────────────────────────────────────────────────────────

function captureThumbnail(): string | undefined {
  try {
    const s = useStore.getState();
    const cells = generateGrid(s.rows, s.cols, 1);
    const fieldValues = computeField(cells, {
      fieldType: s.fieldType,
      origin: s.origin,
      modifiers: s.modifiers,
      flowNoise: s.flowNoiseConfig,
      attractors: s.attractors,
    });
    const cfg: ExportConfig = {
      cells,
      activeCells: s.activeCells,
      rows: s.rows,
      cols: s.cols,
      cellSize: s.cellSize,
      rowGap: s.rowGap,
      colGap: s.colGap,
      markType: s.markType,
      rotation: s.rotation,
      opacity: s.opacity,
      markOptions: s.markOptions,
      sizeMode: s.sizeMode,
      sizeConfig: s.sizeConfig,
      dashLengthMode: s.dashLengthMode,
      dashLengthConfig: s.dashLengthConfig,
      dashThicknessMode: s.dashThicknessMode,
      dashThicknessConfig: s.dashThicknessConfig,
      markGeometryConfig: s.geometryByType[s.markType]!,
      fieldValues,
      fieldType: s.fieldType,
      backgroundColor: s.backgroundColor,
      colorMode: s.mappingMode,
      primaryColor: s.primaryColor,
      gradient: s.gradient,
      paletteStops: s.paletteStops,
      backgroundMode: 'solid',
    };
    const canvas = renderToCanvas(cfg, 200, 200, 1);
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch {
    return undefined;
  }
}

// ── Thumbnail placeholder ────────────────────────────────────────────────────

function ThumbnailCell({ preset }: { preset: Preset }) {
  if (preset.thumbnail) {
    return (
      <img
        src={preset.thumbnail}
        alt=""
        className="w-10 h-10 rounded object-cover flex-shrink-0 border border-white/[0.08]"
      />
    );
  }
  // Placeholder: initials in a dark box
  const initials = preset.name
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
  return (
    <div className="w-10 h-10 rounded flex-shrink-0 bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[10px] text-white/30 font-mono">
      {initials || '?'}
    </div>
  );
}

// ── JSON export helper ───────────────────────────────────────────────────────

function exportPresetJson(preset: Preset) {
  const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gridmotion-${preset.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${preset.createdAt}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Component ────────────────────────────────────────────────────────────────

export function PresetLibrary() {
  const presets = useStore((s) => s.presets);

  const [saveOpen, setSaveOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // ── Save ──────────────────────────────────────────────────────────────────
  function handleSave() {
    if (!nameInput.trim()) return;
    const thumbnail = captureThumbnail();
    useStore.getState().savePreset(nameInput.trim(), categoryInput.trim() || 'General', thumbnail);
    setNameInput('');
    setCategoryInput('');
    setSaveOpen(false);
  }

  // ── Load ──────────────────────────────────────────────────────────────────
  function handleLoad(id: string) {
    useStore.getState().loadPreset(id);
  }

  // ── Delete (two-step) ─────────────────────────────────────────────────────
  function handleDeleteClick(id: string) {
    if (pendingDeleteId === id) {
      useStore.getState().removePreset(id);
      setPendingDeleteId(null);
    } else {
      setPendingDeleteId(id);
    }
  }

  // ── Group by category (sorted desc by createdAt within group) ─────────────
  const groups: Record<string, Preset[]> = {};
  for (const p of presets) {
    if (!groups[p.category]) groups[p.category] = [];
    groups[p.category].push(p);
  }
  for (const cat of Object.keys(groups)) {
    groups[cat].sort((a, b) => b.createdAt - a.createdAt);
  }
  const categoryKeys = Object.keys(groups).sort();

  return (
    <div>
      {/* Save button / form */}
      {!saveOpen ? (
        <button
          onClick={() => setSaveOpen(true)}
          className="w-full text-left text-[11px] uppercase tracking-widest text-white/40 hover:text-white/70 transition-colors mb-3"
        >
          + Save Preset
        </button>
      ) : (
        <div className="mb-4 space-y-2">
          <input
            type="text"
            placeholder="Preset name"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setSaveOpen(false); }}
            autoFocus
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded px-2 py-1.5 text-xs text-white/80 placeholder-white/20 outline-none focus:border-white/20"
          />
          <input
            type="text"
            placeholder="Category (optional)"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setSaveOpen(false); }}
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded px-2 py-1.5 text-xs text-white/80 placeholder-white/20 outline-none focus:border-white/20"
          />
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={!nameInput.trim()}
              className="flex-1 py-1.5 rounded text-[11px] uppercase tracking-widest bg-white/[0.08] text-white/70 hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Save
            </button>
            <button
              onClick={() => { setSaveOpen(false); setNameInput(''); setCategoryInput(''); }}
              className="px-3 py-1.5 rounded text-[11px] uppercase tracking-widest text-white/30 hover:text-white/60 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {presets.length === 0 && (
        <p className="text-xs text-white/20 italic">No presets saved yet.</p>
      )}

      {/* Preset list grouped by category */}
      {categoryKeys.map((cat) => (
        <div key={cat} className="mb-4">
          <div className="text-[10px] uppercase tracking-widest text-white/25 mb-2">{cat}</div>
          <div className="space-y-1">
            {groups[cat].map((preset) => (
              <div
                key={preset.id}
                className="flex items-center gap-2 border border-white/[0.06] rounded px-2 py-2 group"
                onClick={() => { if (pendingDeleteId && pendingDeleteId !== preset.id) setPendingDeleteId(null); }}
              >
                {/* Thumbnail */}
                <ThumbnailCell preset={preset} />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white/80 truncate">{preset.name}</div>
                  <div className="text-[10px] text-white/25 tabular-nums">
                    {new Date(preset.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {/* Load */}
                  <button
                    onClick={() => handleLoad(preset.id)}
                    title="Load preset"
                    className="w-6 h-6 flex items-center justify-center text-white/30 hover:text-white/70 transition-colors text-sm"
                  >
                    →
                  </button>

                  {/* Export JSON */}
                  <button
                    onClick={() => exportPresetJson(preset)}
                    title="Export JSON"
                    className="w-6 h-6 flex items-center justify-center text-white/30 hover:text-white/70 transition-colors text-sm"
                  >
                    ↓
                  </button>

                  {/* Delete (two-step) */}
                  {pendingDeleteId === preset.id ? (
                    <button
                      onClick={() => handleDeleteClick(preset.id)}
                      title="Confirm delete"
                      className="px-1.5 h-6 flex items-center justify-center text-[10px] uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      onClick={() => handleDeleteClick(preset.id)}
                      title="Delete preset"
                      className="w-6 h-6 flex items-center justify-center text-white/20 hover:text-white/60 transition-colors text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
