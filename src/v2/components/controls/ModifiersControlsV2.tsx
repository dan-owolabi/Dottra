import { useStore } from '../../../store';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { IconModifierInvert, IconModifierClamp } from '../icons';

const MODIFIERS_SCHEMA: FieldSchema[] = [
  {
    id: 'invert',
    type: 'toggle',
    label: 'Invert',
    icon: <IconModifierInvert className="w-[14px] h-[14px]" />,
    value: (s) => s.modifiers.invert,
    onChange: (s) => (val: boolean) => s.setModifiers({ invert: val })
  },
  {
    id: 'clamp',
    type: 'toggle',
    label: 'Clamp',
    icon: <IconModifierClamp className="w-[14px] h-[14px]" />,
    value: (s) => s.modifiers.clampEnabled,
    onChange: (s) => (val: boolean) => s.setModifiers({ clampEnabled: val })
  }
];

/** Every modifier is always listed; its toggle turns it on or off. */
export function ModifiersControlsV2() {
  const store = useStore();

  return (
    <SidebarSection title="Modifiers">
      <FieldRenderer schema={MODIFIERS_SCHEMA} store={store} />
    </SidebarSection>
  );
}
