import { CanvasPanel } from '../components/canvas/CanvasPanel';
import { Sidebar } from './components/Sidebar';
import { LeftPanel } from './components/left/LeftPanel';
import { CanvasToolbar } from './components/CanvasToolbar';
import { TopBar } from './components/TopBar';
import { TooltipLayer } from './components/ui/complex/Tooltip';
import { useCompact } from './hooks/useCompact';
import { MobileEditor } from './mobile/MobileEditor';
import { Onboarding } from './onboarding/Onboarding';
import { useStore } from '../store';

/**
 * The editor for an open pattern (ProjectEditor loads it): top bar over the three columns, or on
 * phones and narrow tablets the canvas with a tab bar of sections (MobileEditor)
 */
export default function AppV2() {
  const uiTheme = useStore((s) => s.uiTheme);
  const compact = useCompact();

  return (
    <div data-theme={uiTheme} className="v2-root flex flex-col gap-[8px] p-[8px] h-dvh w-screen overflow-hidden bg-ds-canvas text-ds-fg-strong">
      <TopBar />

      {compact ? (
        <MobileEditor />
      ) : (
        <div className="flex-1 min-h-0 flex gap-[8px]">
          <LeftPanel />

          {/* Main Canvas Area — CanvasPanel has no intrinsic height, so it must stretch, not be centered.
              Rounded like the floating columns; it shows the artwork background, so it clips to the radius. */}
          <div className="flex-1 min-w-0 relative flex rounded-ds-card overflow-hidden">
            <CanvasPanel variant="v2" toolbar={(vp) => <CanvasToolbar vp={vp} />} />
          </div>

          {/* Fixed Right Sidebar */}
          <Sidebar />
        </div>
      )}

      {/* One tooltip for every control with data-tooltip (icon buttons get it from aria-label) */}
      <TooltipLayer />

      {/* First visit: the welcome, then the tour if they take it */}
      <Onboarding />
    </div>
  );
}
