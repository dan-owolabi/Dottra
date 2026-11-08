import { forwardRef, useState } from 'react';
import { IconEye, IconEyeClosed } from '../icons';
import { Input, type InputProps } from '../ui/primitives/Input';

/**
 * A password field with an eye at the end that shows or hides what's typed (sign-in, reset,
 * profile). The eye keeps focus in the field, so typing carries on after a click.
 */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'trailing'>>(
  (props, ref) => {
    const [shown, setShown] = useState(false);
    return (
      <Input
        ref={ref}
        {...props}
        type={shown ? 'text' : 'password'}
        trailing={
          <button
            type="button"
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            disabled={props.disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShown((s) => !s)}
            className="flex shrink-0 items-center justify-center w-[20px] h-[20px] -mr-[2px] rounded-ds-control text-ds-fg-subtle hover:text-ds-fg-strong focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ds-accent cursor-pointer [&>svg]:w-[14px] [&>svg]:h-[14px]"
          >
            {shown ? <IconEyeClosed /> : <IconEye />}
          </button>
        }
      />
    );
  }
);

PasswordInput.displayName = 'PasswordInput';
