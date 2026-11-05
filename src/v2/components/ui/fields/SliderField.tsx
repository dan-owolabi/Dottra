import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { SliderInput } from '../primitives/Slider';
import type { SliderInputProps } from '../primitives/Slider';

interface SliderFieldProps extends Omit<SliderInputProps, 'className'> {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
}

export function SliderField({ label, icon, description, className, ...props }: SliderFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <SliderInput className="w-full" aria-label={label} {...props} />
    </Field>
  );
}
