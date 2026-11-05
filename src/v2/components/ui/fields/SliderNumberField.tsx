import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { NumberInput } from '../primitives/NumberInput';
import { FieldGroup } from '../layout/FieldGroup';

interface SliderNumberFieldProps {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  
  // First Input
  value1: number;
  onChange1: (val: number) => void;
  suffix1?: string;
  
  // Second Input
  value2: number;
  onChange2: (val: number) => void;
  suffix2?: string;
}

export function SliderNumberField({ 
  label, icon, description, className, 
  value1, onChange1, suffix1, 
  value2, onChange2, suffix2 
}: SliderNumberFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <FieldGroup orientation="horizontal" className="w-full">
        <NumberInput value={value1} onChange={onChange1} suffix={suffix1} className="flex-1" />
        <NumberInput value={value2} onChange={onChange2} suffix={suffix2} className="flex-1" />
      </FieldGroup>
    </Field>
  );
}
