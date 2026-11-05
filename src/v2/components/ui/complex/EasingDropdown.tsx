import { ListDropdown } from '../primitives/Dropdown';
import type { ListDropdownOption } from '../primitives/Dropdown';

const IconLinear = () => (
  <svg viewBox="0 0 13 13" fill="none" width="13" height="13">
    <path d="M 2 11 L 11 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconEaseInOut = () => (
  <svg viewBox="0 0 13 13" fill="none" width="13" height="13">
    <path d="M 2 11 C 6 11 7 2 11 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconEaseIn = () => (
  <svg viewBox="0 0 13 13" fill="none" width="13" height="13">
    <path d="M 2 11 C 7 11 11 7 11 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconEaseOut = () => (
  <svg viewBox="0 0 13 13" fill="none" width="13" height="13">
    <path d="M 2 11 C 2 6 6 2 11 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Must match EasingType in src/core/motion.ts
export const EASING_OPTIONS: ListDropdownOption[] = [
  { label: 'Linear', value: 'linear', icon: <IconLinear /> },
  { label: 'Ease-in', value: 'ease-in', icon: <IconEaseIn /> },
  { label: 'Ease-out', value: 'ease-out', icon: <IconEaseOut /> },
  { label: 'Ease-in-out', value: 'ease-in-out', icon: <IconEaseInOut /> }
];

interface EasingDropdownProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function EasingDropdown({ value, onChange, className }: EasingDropdownProps) {
  return (
    <ListDropdown
      value={value}
      onChange={onChange}
      options={EASING_OPTIONS}
      className={className}
      origin="bottom-right"
    />
  );
}
