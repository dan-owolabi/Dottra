import type { ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

interface ThumbnailCardProps {
  /** Image URL, or any node (e.g. a placeholder) */
  thumbnail?: string | ReactNode;
  title: string;
  meta?: string;
  selected?: boolean;
  onClick: () => void;
  /** Small icon buttons shown on hover / focus, top-right of the thumbnail */
  actions?: ReactNode;
  /** Keep the actions shown (e.g. while a menu they opened is open) */
  actionsOpen?: boolean;
}

/**
 * Thumbnail above a centred name. Control radius outside, chip radius on the
 * image (8 − 4px padding), segment type for the name. Hover = control fill,
 * selected = the stronger control fill (no stroke).
 */
export function ThumbnailCard({ thumbnail, title, meta, selected = false, onClick, actions, actionsOpen = false }: ThumbnailCardProps) {
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={cn(
          "flex flex-col items-center gap-[6px] w-full p-[4px] pb-[6px] rounded-ds-control text-ds-ui font-medium outline-none transition-[color,background-color,box-shadow] focus-visible:ring-1 focus-visible:ring-ds-accent",
          selected
            ? "bg-ds-control-strong text-ds-fg"
            : "text-ds-fg-muted hover:bg-ds-control hover:text-ds-fg"
        )}
      >
        <div className="aspect-square w-full rounded-ds-chip overflow-hidden bg-ds-control-strong">
          {typeof thumbnail === 'string'
            ? <img src={thumbnail} alt="" className="w-full h-full object-cover" draggable={false} />
            : thumbnail}
        </div>
        <span className="truncate max-w-full">{title}</span>
        {meta && <span className="-mt-[4px] text-ds-caption font-normal text-ds-fg-subtle truncate max-w-full">{meta}</span>}
      </button>
      {actions && (
        <div className={cn("absolute top-[8px] right-[8px] flex gap-[4px] transition-opacity", actionsOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100")}>
          {actions}
        </div>
      )}
    </div>
  );
}
