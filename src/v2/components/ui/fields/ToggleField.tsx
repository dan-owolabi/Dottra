import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { Toggle } from '../primitives/Toggle';

interface ToggleFieldProps {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  action?: ReactNode;
}

export function ToggleField({ label, icon, description, className, checked, onChange, action }: ToggleFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <div className="flex items-center justify-end w-full gap-[12px]">
        <Toggle aria-label={label} checked={checked} onChange={onChange} />
        {action && (
          <div className="flex items-center justify-center text-ds-fg-subtle cursor-pointer hover:text-ds-fg transition-colors">
            {action}
          </div>
        )}
      </div>
    </Field>
  );
}
