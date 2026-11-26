import { useMemo } from 'react';
import { cn } from '../design-system/cn';
import { LivePattern } from './LivePattern';
import { lookState, type Look } from './previewState';

/**
 * One pattern filling the box it's placed in, for the use cases' rebuilt work. Its grid has the
 * box's proportions, so it fills it exactly. It moves while it's on screen (LivePattern stops it
 * otherwise). `over` draws its marks alone, over whatever is behind (a photograph).
 */
export function Marks({ look, over = false, className }: { look: Look; over?: boolean; className?: string }) {
  const state = useMemo(() => lookState(look), [look]);
  return <LivePattern state={state} fit="contain" transparent={over} playing={look.motion !== 'none'} className={cn("absolute", className ?? "inset-0")} />;
}
