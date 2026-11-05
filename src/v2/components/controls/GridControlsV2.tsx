import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../../store';
import { PERFORMANCE_THRESHOLD } from '../../../core/grid';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { Field } from '../ui/layout/Field';
import { FieldGroup } from '../ui/layout/FieldGroup';
import { NumberInput } from '../ui/primitives/NumberInput';
import { SliderInput } from '../ui/primitives/Slider';
import { SegmentedControl, cn } from '../ui/primitives/SegmentedControl';
import { IconCells, IconGap, IconAlignLeft, IconAlignCenter, IconAlignRight } from '../icons';

// Same bounds as v1's GridControls
const clampCells = (v: number) => Math.max(2, Math.min(500, Math.round(v)));

// v1's warning tiers (CLAUDE.md: warn as the grid nears the performance limits)
const NEAR_LIMIT = Math.round(PERFORMANCE_THRESHOLD * 0.8); // 8,000
const VERY_LARGE = 62_500;  // 250×250
const EXTREME = 160_000;    // 400×400: export gets slow
const sizeNote = (cells: number) =>
  cells >= EXTREME ? 'Export may be slow'
  : cells >= VERY_LARGE ? 'Very large grid'
  : cells >= PERFORMANCE_THRESHOLD ? 'Performance renderer'
  : cells >= NEAR_LIMIT ? `Performance at ${PERFORMANCE_THRESHOLD.toLocaleString()}`
  : null;

/**
 * Rows/Columns keep the cells you had. The store's setRows/setCols start the grid empty
 * (v1's behaviour), which in v2 blanks the canvas to placeholder dots. A full grid stays
 * full; otherwise the active cells still inside the new size stay on.
 */
function resize(dim: 'rows' | 'cols', n: number) {
  const s = useStore.getState();
  if ((dim === 'rows' ? s.rows : s.cols) === n) return;
  const before = Object.keys(s.activeCells);
  const wasFull = before.length >= s.rows * s.cols;
  (dim === 'rows' ? s.setRows : s.setCols)(n);
  if (wasFull) { s.activateAll(); return; }
  const { rows, cols } = useStore.getState();
  const keep = before.filter((id) => {
    const m = /^r(\d+)c(\d+)$/.exec(id);
    return !!m && Number(m[1]) < rows && Number(m[2]) < cols;
  });
  if (keep.length) s.activateCells(keep);
}

// Which gap the Gap slider edits: column gap, row gap, or both
type GapMode = 'col' | 'row' | 'both';

export function GridControlsV2() {
  const store = useStore(useShallow((s) => ({
    rows: s.rows, cols: s.cols, activateAll: s.activateAll, clearAll: s.clearAll,
    rowGap: s.rowGap, colGap: s.colGap, setRowGap: s.setRowGap, setColGap: s.setColGap,
  })));
  const [gapMode, setGapMode] = useState<GapMode>('both');

  const GRID_SCHEMA: FieldSchema[] = [
    {
      id: 'cells',
      type: 'custom',
      label: 'Cells',
      icon: <IconCells className="w-[14px] h-[14px]" />,
      render: ({ label, icon, store }) => (
        <Field label={label} icon={icon}>
          <FieldGroup orientation="vertical" className="w-full">
            <FieldGroup orientation="horizontal" className="w-full">
              {/* Applied on Enter/blur, not per keystroke: typing 120 would otherwise rebuild the grid at 1, 12 and 120 */}
              <NumberInput aria-label="Rows" live={false} min={2} max={500} step={1} value={store.rows} onChange={(v) => resize('rows', clampCells(v))} suffix="R" className="flex-1" />
              <NumberInput aria-label="Columns" live={false} min={2} max={500} step={1} value={store.cols} onChange={(v) => resize('cols', clampCells(v))} suffix="C" className="flex-1" />
            </FieldGroup>
            {/* Same track as the Gap mode row; these are one-shot actions, not a selection */}
            <div className="flex items-center w-full p-px rounded-ds-control bg-ds-control">
              {([['All', store.activateAll], ['Clear', store.clearAll]] as const).map(([name, action]) => (
                <button
                  key={name}
                  type="button"
                  onClick={action}
                  aria-label={name === 'All' ? 'Activate all cells' : 'Clear all cells'}
                  className="flex-[1_0_0] px-[9px] py-[7px] rounded-ds-segment text-ds-ui font-medium text-ds-fg-muted transition-[color,background-color,box-shadow] hover:text-ds-fg hover:bg-ds-control-active hover:shadow-ds-segment active:bg-ds-control-strong"
                >
                  {name}
                </button>
              ))}
            </div>
            {sizeNote(store.rows * store.cols) && (
              <p className={cn(
                "text-ds-caption px-[2px]",
                store.rows * store.cols >= VERY_LARGE ? "text-ds-danger" : "text-ds-fg-subtle"
              )}>
                {(store.rows * store.cols).toLocaleString()} cells · {sizeNote(store.rows * store.cols)}
              </p>
            )}
          </FieldGroup>
        </Field>
      )
    },
    {
      id: 'gap',
      type: 'custom',
      label: 'Gap',
      icon: <IconGap className="w-[14px] h-[14px]" />,
      render: ({ label, icon, store }) => {
        const handleGapChange = (val: number) => {
          if (gapMode === 'row' || gapMode === 'both') store.setRowGap(val);
          if (gapMode === 'col' || gapMode === 'both') store.setColGap(val);
        };
        const gapValue = gapMode === 'col' ? store.colGap : store.rowGap;
        return (
          <Field label={label} icon={icon}>
            <FieldGroup orientation="vertical" className="w-full">
              <SliderInput className="w-full" aria-label="Gap" value={gapValue} min={0} max={100} onChange={handleGapChange} />
              <SegmentedControl
                className="w-full"
                value={gapMode}
                onChange={(v) => setGapMode(v as GapMode)}
                options={[
                  { label: <IconAlignLeft className="w-[14px] h-[14px] text-current" />, value: 'col', ariaLabel: 'Column gap' },
                  { label: <IconAlignCenter className="w-[14px] h-[14px] text-current" />, value: 'row', ariaLabel: 'Row gap' },
                  { label: <IconAlignRight className="w-[14px] h-[14px] text-current" />, value: 'both', ariaLabel: 'Both gaps' }
                ]}
              />
            </FieldGroup>
          </Field>
        );
      }
    }
  ];

  return (
    <SidebarSection title="Grid">
      <FieldRenderer schema={GRID_SCHEMA} store={store} />
    </SidebarSection>
  );
}
