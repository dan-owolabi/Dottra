import type { ComponentType, SVGProps } from 'react';
import type { StoreState } from '../../store';
import { GridControlsV2 } from './controls/GridControlsV2';
import { MarksControlsV2 } from './controls/MarksControlsV2';
import { FieldControlsV2 } from './controls/FieldControlsV2';
import { ColorControlsV2 } from './controls/ColorControlsV2';
import { MotionControlsV2 } from './controls/MotionControlsV2';
import { IconCells, IconColorMark, IconFieldType, IconMarks, IconMotionType } from './icons';

export type SectionId = 'grid' | 'marks' | 'field' | 'color' | 'motion';

export interface ControlSection {
  id: SectionId;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  Controls: ComponentType;
  /** Only shown when this is true (Field: only in Field size mode) */
  visible?: (s: Pick<StoreState, 'sizeMode'>) => boolean;
}

/**
 * The design's controls, in order: the desktop sidebar shows them stacked (Sidebar.tsx), phones
 * show one at a time in a sheet, chosen from the tab bar (MobileEditor.tsx).
 */
export const SECTIONS: readonly ControlSection[] = [
  { id: 'grid', label: 'Grid', icon: IconCells, Controls: GridControlsV2 },
  { id: 'marks', label: 'Marks', icon: IconMarks, Controls: MarksControlsV2 },
  { id: 'field', label: 'Field', icon: IconFieldType, Controls: FieldControlsV2, visible: (s) => s.sizeMode === 'field' },
  { id: 'color', label: 'Color', icon: IconColorMark, Controls: ColorControlsV2 },
  { id: 'motion', label: 'Motion', icon: IconMotionType, Controls: MotionControlsV2 },
];
