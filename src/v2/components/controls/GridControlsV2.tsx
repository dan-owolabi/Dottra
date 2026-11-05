import { useState } from 'react';
import { useStore } from '../../../store';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { Field } from '../ui/layout/Field';
import { FieldGroup } from '../ui/layout/FieldGroup';
import { NumberInput } from '../ui/primitives/NumberInput';
import { SliderInput } from '../ui/primitives/Slider';
import { SegmentedControl } from '../ui/primitives/SegmentedControl';
import { IconCells, IconGap, IconAlignLeft, IconAlignCenter, IconAlignRight } from '../icons';

// Same bounds as v1's GridControls
const clampCells = (v: number) => Math.max(2, Math.min(500, Math.round(v)));

// Which gap the Gap slider edits: column gap, row gap, or both
type GapMode = 'col' | 'row' | 'both';

export function GridControlsV2() {
  const store = useStore();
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
              <NumberInput aria-label="Rows" value={store.rows} onChange={(v) => store.setRows(clampCells(v))} suffix="R" className="flex-1" />
              <NumberInput aria-label="Columns" value={store.cols} onChange={(v) => store.setCols(clampCells(v))} suffix="C" className="flex-1" />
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
              <SliderInput className="w-full" value={gapValue} min={0} max={100} onChange={handleGapChange} />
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
