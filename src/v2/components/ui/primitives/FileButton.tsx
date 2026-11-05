import { useRef, type ReactNode } from 'react';
import { Button } from './Button';

interface FileButtonProps {
  accept?: string;
  onFile: (file: File) => void;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

/** A Button that opens the file picker; the native input stays hidden. */
export function FileButton({ accept, onFile, children, icon, className }: FileButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button className={className} icon={icon} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = ''; // allow choosing the same file again
        }}
      />
    </>
  );
}
