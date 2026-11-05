import { cn } from './SegmentedControl';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  'aria-label'?: string;
}

export function Toggle({ checked, onChange, className, 'aria-label': ariaLabel }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-[18px] w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-accent",
        checked ? "bg-ds-toggle-on" : "bg-ds-control-strong",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block h-[14px] w-[14px] transform rounded-full bg-white shadow ring-0 transition-transform duration-200 ease-in-out",
          checked ? "translate-x-[7px]" : "-translate-x-[7px]"
        )}
      />
    </button>
  );
}
