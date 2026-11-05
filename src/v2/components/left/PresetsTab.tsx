import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../../store';
import type { Preset } from '../../../store/slices/preset';
import { captureThumbnail, exportPresetJson } from '../../../components/export/thumbnail';
import { Button } from '../ui/primitives/Button';
import { IconButton } from '../ui/primitives/IconButton';
import { Input } from '../ui/primitives/Input';
import { FieldGroup } from '../ui/layout/FieldGroup';
import { ChipGroup } from '../ui/complex/ChipGroup';
import { ThumbnailCard } from '../ui/complex/ThumbnailCard';
import { cn } from '../../design-system/cn';
import { importLocalPresets, readLocalPresets } from '../../cloud/presets';

const ICON = "w-[12px] h-[12px]";

function Initials({ name }: { name: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').slice(0, 2).join('');
  return (
    <div className="w-full h-full flex items-center justify-center text-ds-heading text-ds-fg-subtle">
      {initials || '?'}
    </div>
  );
}

function SaveForm({ onDone }: { onDone: () => void }) {
  const savePreset = useStore((s) => s.savePreset);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');

  const save = () => {
    if (!name.trim()) return;
    savePreset(name, category, captureThumbnail());
    onDone();
  };

  return (
    <form
      className="flex flex-col gap-[8px] ds-enter"
      onSubmit={(e) => { e.preventDefault(); save(); }}
      onKeyDown={(e) => { if (e.key === 'Escape') onDone(); }}
    >
      <Input autoFocus aria-label="Preset name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <Input aria-label="Category" placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
      <FieldGroup>
        <Button className="flex-1" onClick={onDone}>Cancel</Button>
        <Button className="flex-1" variant="primary" type="submit" disabled={!name.trim()}>Save</Button>
      </FieldGroup>
    </form>
  );
}

export function PresetsTab() {
  const presets = useStore((s) => s.presets);
  const loading = useStore((s) => s.presetsLoading);
  const error = useStore((s) => s.presetsError);
  const loadPreset = useStore((s) => s.loadPreset);
  const removePreset = useStore((s) => s.removePreset);
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState('all');
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const confirmTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(confirmTimer.current), []);

  // Presets saved in this browser before sign-in existed: offer to move them into the account
  const [localCount, setLocalCount] = useState(() => readLocalPresets().length);
  const [importing, setImporting] = useState(false);
  const [importFailed, setImportFailed] = useState(false);
  const runImport = async () => {
    setImporting(true);
    setImportFailed(false);
    try {
      await importLocalPresets();
      setLocalCount(0);
    } catch {
      setImportFailed(true);
    } finally {
      setImporting(false);
    }
  };

  const categories = useMemo(() => [...new Set(presets.map((p) => p.category))].sort(), [presets]);
  const visible = useMemo(
    () => presets
      .filter((p) => category === 'all' || p.category === category)
      .sort((a, b) => b.createdAt - a.createdAt),
    [presets, category],
  );

  // Delete takes two clicks; the confirm state expires after 3s
  const requestDelete = (p: Preset) => {
    window.clearTimeout(confirmTimer.current);
    if (confirmId === p.id) {
      removePreset(p.id);
      setConfirmId(null);
      if (loadedId === p.id) setLoadedId(null);
      return;
    }
    setConfirmId(p.id);
    confirmTimer.current = window.setTimeout(() => setConfirmId(null), 3000);
  };

  return (
    <div className="flex flex-col gap-[12px] flex-1 min-h-0">
      <div className="flex items-center justify-between min-h-[18px]">
        <p className="text-ds-title text-ds-fg-subtle">My presets</p>
        {!saving && (
          <Button size="sm" variant="ghost" icon={<Plus className={ICON} strokeWidth={1.5} />} onClick={() => setSaving(true)}>
            Save
          </Button>
        )}
      </div>

      {saving && <SaveForm onDone={() => setSaving(false)} />}

      {localCount > 0 && (
        <div className="flex items-center justify-between gap-[8px] rounded-ds-control bg-ds-control pl-[10px] pr-[4px] py-[4px]">
          <p className="text-ds-value text-ds-fg-muted">{localCount} in this browser</p>
          <Button size="sm" variant="primary" disabled={importing} onClick={runImport}>
            {importing ? 'Importing' : 'Import'}
          </Button>
        </div>
      )}

      {(error || importFailed) && (
        <p role="alert" className="text-ds-value text-ds-danger">{importFailed ? 'Import failed' : error}</p>
      )}

      {categories.length > 1 && (
        <ChipGroup
          aria-label="Preset category"
          value={category}
          onChange={setCategory}
          options={[{ value: 'all', label: 'All' }, ...categories.map((c) => ({ value: c, label: c }))]}
        />
      )}

      <div className="flex-1 min-h-0 overflow-y-auto pb-[16px]">
        {visible.length > 0 ? (
          <div className="grid grid-cols-2 gap-[4px] p-px">
            {visible.map((p) => (
              <ThumbnailCard
                key={p.id}
                title={p.name}
                meta={new Date(p.createdAt).toLocaleDateString()}
                thumbnail={p.thumbnail ?? <Initials name={p.name} />}
                selected={loadedId === p.id}
                onClick={() => { loadPreset(p.id); setLoadedId(p.id); }}
                actions={
                  <>
                    <IconButton
                      size="sm"
                      aria-label={`Export ${p.name} as JSON`}
                      icon={<Download className={ICON} strokeWidth={1.5} />}
                      onClick={() => exportPresetJson(p)}
                    />
                    <IconButton
                      size="sm"
                      aria-label={confirmId === p.id ? `Confirm delete ${p.name}` : `Delete ${p.name}`}
                      className={cn(confirmId === p.id && "bg-ds-danger text-ds-on-accent hover:bg-ds-danger")}
                      icon={<Trash2 className={ICON} strokeWidth={1.5} />}
                      onClick={() => requestDelete(p)}
                    />
                  </>
                }
              />
            ))}
          </div>
        ) : !saving && (
          <p className="pt-[16px] text-center text-ds-field text-ds-fg-subtle">{loading ? 'Loading' : 'No presets'}</p>
        )}
      </div>
    </div>
  );
}
