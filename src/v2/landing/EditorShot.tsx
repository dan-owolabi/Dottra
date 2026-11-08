import { useMemo } from 'react';
import type { UiTheme } from '../../store/slices/ui';
import { cn } from '../design-system/cn';
import { LivePattern } from './LivePattern';
import { templateState } from './previewState';

/** The design open in the captured editor (public/landing/editor-*.png) */
const DESIGN = 'backdrop-ripple';

/**
 * A real shot of the editor with its canvas playing: the screenshot is still, and a live
 * pattern laid exactly over the shot's artwork area plays the same design. The overlay's place
 * (`area`) comes from the capture, as a share of the shot, so it scales with it.
 */
export function EditorShot({ theme, area }: { theme: UiTheme; area: string }) {
  const state = useMemo(() => templateState(DESIGN, theme), [theme]);

  return (
    <div className="p-[6px] bg-ds-surface rounded-ds-popover border border-ds-hairline shadow-ds-raised">
      <div className="relative overflow-hidden rounded-ds-card">
        <img
          src={`/landing/editor-${theme}.png`}
          width={1440}
          height={900}
          alt="The Dottra editor: the pattern in the middle, its controls on the right"
          className="block w-full h-auto"
        />
        {state && <LivePattern state={state} fit="contain" className={cn("absolute", area)} />}
      </div>
    </div>
  );
}
