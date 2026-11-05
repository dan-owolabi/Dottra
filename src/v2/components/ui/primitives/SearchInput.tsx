import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../../design-system/cn';
import { Kbd } from './Kbd';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Focus the field with ⌘K / Ctrl+K */
  shortcut?: boolean;
  className?: string;
  'aria-label'?: string;
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Input with a search glyph and shortcut hint. Same box as Input: control height, fill, radius, field type. */
export function SearchInput({ value, onChange, placeholder = 'Search', shortcut = false, className, 'aria-label': ariaLabel }: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut]);

  return (
    <label className={cn("flex items-center gap-[6px] h-(--ds-control-h) w-full rounded-ds-control bg-ds-control pl-[8px] pr-[6px] cursor-text focus-within:ring-1 focus-within:ring-ds-accent", className)}>
      <Search className="w-[14px] h-[14px] text-ds-fg-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.stopPropagation(); onChange(''); } }}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="flex-1 min-w-0 bg-transparent text-ds-field text-ds-fg placeholder:text-ds-fg-subtle outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {shortcut && !value && <Kbd>{IS_MAC ? '⌘K' : 'Ctrl K'}</Kbd>}
    </label>
  );
}
