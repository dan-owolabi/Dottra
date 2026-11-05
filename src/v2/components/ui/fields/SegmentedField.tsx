import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { SegmentedControl } from '../primitives/SegmentedControl';

interface Option {
  label: ReactNode;
  value: string;
}

interface SegmentedFieldProps {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  variant?: 'default' | 'accent';
  labelWidth?: string;
}

export function SegmentedField({ label, icon, description, className, value, onChange, options, variant, labelWidth }: SegmentedFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className} labelWidth={labelWidth}>
      <SegmentedControl value={value} onChange={onChange} options={options} variant={variant} className="w-full" />
    </Field>
  );
}
