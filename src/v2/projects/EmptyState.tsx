import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../../store';
import type { Template } from '../../store/slices/template';
import { GridBackdrop } from '../components/auth/GridBackdrop';
import { LogoMark } from '../components/brand/Logo';
import { ThumbnailCard } from '../components/ui/complex/ThumbnailCard';
import { Button } from '../components/ui/primitives/Button';
import { findTemplate } from '../templates/apply';
import { useTemplateThumbnails } from '../templates/thumbnails';
import { NEW_PROJECT_URL } from './api';

/** Starting points for a first pattern: one or two from each template group */
const STARTERS = [
  'dot-grid', 'pixel-grid', 'flow-field-dashes', 'noise-halftone',
  'radial-dash-rings', 'radial-burst', 'node-network', 'text-bold-m',
] as const;

const fromTemplate = (id: string) => {
  window.location.href = `${NEW_PROJECT_URL}?template=${encodeURIComponent(id)}`;
};

/**
 * A new account's dashboard: the app's own marks moving behind "Start a pattern" (the sign-in
 * page's backdrop, so the first screens feel alike), then templates to start from.
 */
export function EmptyState({ onNew }: { onNew: () => void }) {
  const uiTheme = useStore((s) => s.uiTheme);
  const starters = useMemo(() => STARTERS.map((id) => findTemplate(id)).filter((t): t is Template => !!t), []);
  const thumbs = useTemplateThumbnails(starters, uiTheme);

  return (
    <main className="flex-1 flex flex-col">
      <section className="relative shrink-0 h-[min(52vh,420px)] min-h-[280px] overflow-hidden flex items-center justify-center border-b border-ds-hairline">
        {/* Fades out toward the edges, as on sign-in */}
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]">
          <GridBackdrop theme={uiTheme} />
        </div>

        <div className="relative flex flex-col items-center gap-[16px] bg-ds-surface rounded-ds-popover border border-ds-hairline px-[32px] pt-[28px] pb-[24px]">
          <div className="flex items-center justify-center w-[44px] h-[44px] rounded-ds-control bg-ds-accent">
            <LogoMark className="w-[26px] h-[26px] text-ds-on-accent" />
          </div>
          <h2 className="text-ds-heading text-ds-fg-strong">Start a pattern</h2>
          <Button variant="accent" size="lg" icon={<Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />} onClick={onNew}>
            New pattern
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-[12px] p-[16px]">
        <h2 className="text-ds-title text-ds-fg-subtle">Templates</h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[4px]">
          {starters.map((t) => (
            <ThumbnailCard
              key={t.id}
              title={t.name}
              thumbnail={thumbs[t.id] ?? <div className="w-full h-full animate-pulse" />}
              onClick={() => fromTemplate(t.id)}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
