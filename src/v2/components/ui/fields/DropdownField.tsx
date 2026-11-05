import type { ReactNode } from 'react';
import { Field } from '../layout/Field';
import { ListDropdown } from '../primitives/Dropdown';
import type { ListDropdownOption } from '../primitives/Dropdown';

interface DropdownFieldProps {
  label: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  value: string;
  onChange: (value: string) => void;
  options: ListDropdownOption[];
}

export function DropdownField({ label, icon, description, className, value, onChange, options }: DropdownFieldProps) {
  return (
    <Field label={label} icon={icon} description={description} className={className}>
      <ListDropdown className="w-full" value={value} onChange={onChange} options={options} />
    </Field>
  );
}
