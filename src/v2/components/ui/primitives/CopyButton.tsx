import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from './Button';

interface CopyButtonProps {
  /** Called on click so the copied text is always current */
  getText: () => string;
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent';
  disabled?: boolean;
  className?: string;
}

type CopyState = 'idle' | 'copied' | 'failed';

export function CopyButton({ getText, children, variant = 'secondary', disabled, className }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = (next: CopyState) => {
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1500);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      flash('copied');
    } catch {
      flash('failed');
    }
  };

  return (
    <Button
      variant={variant}
      disabled={disabled}
      className={className}
      onClick={copy}
      icon={state === 'copied'
        ? <Check className="w-[14px] h-[14px]" strokeWidth={1.5} />
        : <Copy className="w-[14px] h-[14px]" strokeWidth={1.5} />}
    >
      <span aria-live="polite">
        {state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : children}
      </span>
    </Button>
  );
}
