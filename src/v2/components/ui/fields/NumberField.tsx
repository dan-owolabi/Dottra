import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { NumberInput } from '../primitives/NumberInput';
import type { NumberInputProps } from '../primitives/NumberInput';

interface NumberFieldProps extends Omit<NumberInputProps, 'className'> {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
}

export function NumberField({ label, icon, description, className, ...props }: NumberFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <NumberInput className="w-full" aria-label={label} {...props} />
    </Field>
  );
}
