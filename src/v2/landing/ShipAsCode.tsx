import { useMemo } from 'react';
import { Button } from '../components/ui/primitives/Button';
import { PAGE_BUTTON } from './styles';
import { NEW_PROJECT_URL } from '../projects/api';
import type { UiTheme } from '../../store/slices/ui';
import { LivePattern } from './LivePattern';
import { graphState } from './previewState';
import { SectionHeader } from './SectionHeader';

/**
 * After pryzm.design's "Ship it as code, not a video": a pattern playing live with the React
 * export's real usage over it. generateReactComponent (src/renderers/export/ReactExporter.ts)
 * writes a self-contained DottraCanvas.tsx whose only import is React.
 */
export function ShipAsCode({ theme }: { theme: UiTheme }) {
  const state = useMemo(() => graphState('dash', 'flow-noise', 'wave', theme, 64), [theme]);

  return (
    <section id="export" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <SectionHeader
        title="Ship it as code, not just video."
        line="Export a React component or CSS, or render MP4, GIF, PNG and SVG."
        action={<Button size="lg" className={PAGE_BUTTON} onClick={() => { window.location.href = NEW_PROJECT_URL; }}>Start a pattern →</Button>}
      />

      <div className="relative mt-[40px] h-[360px] md:h-[440px] overflow-hidden rounded-ds-popover border border-ds-hairline">
        <LivePattern state={state} className="absolute inset-0" />
        <pre className="absolute left-[16px] bottom-[16px] right-[16px] sm:right-auto m-0 p-[14px] overflow-x-auto bg-ds-popover rounded-ds-card shadow-ds-popover font-mono text-ds-ui leading-[1.7] text-ds-popover-fg-muted">
          <code>
            <span className="text-ds-popover-fg">import</span> DottraCanvas <span className="text-ds-popover-fg">from</span> './DottraCanvas'{'\n\n'}
            {'<'}<span className="text-ds-popover-fg">DottraCanvas</span> width={'{'}800{'}'} height={'{'}400{'}'} {'/>'}
          </code>
        </pre>
      </div>
      <p className="mt-[14px] text-center text-ds-label text-ds-fg-muted">
        The React export is one file, with no dependencies beyond React.
      </p>
    </section>
  );
}
