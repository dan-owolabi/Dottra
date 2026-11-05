import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { ColorPicker } from '../primitives/ColorPicker';

interface ColorFieldProps {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  color: string;
  onChange: (color: string) => void;
}

export function ColorField({ label, icon, description, className, color, onChange }: ColorFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <ColorPicker className="w-full" color={color} onChange={onChange} />
    </Field>
  );
}
