import { CanvasPanel } from '../components/canvas/CanvasPanel';
import { Sidebar } from './components/Sidebar';
import { LeftPanel } from './components/left/LeftPanel';
import { CanvasToolbar } from './components/CanvasToolbar';
import { useStore } from '../store';

export default function AppV2() {
  const uiTheme = useStore((s) => s.uiTheme);

  return (
    <div data-theme={uiTheme} className="v2-root flex h-screen w-screen overflow-hidden bg-ds-canvas text-ds-fg-strong">
      <LeftPanel />

      {/* Main Canvas Area — CanvasPanel has no intrinsic height, so it must stretch, not be centered */}
      <div className="flex-1 min-w-0 relative flex">
        <CanvasPanel variant="v2" toolbar={(vp) => <CanvasToolbar vp={vp} />} />
      </div>

      {/* Fixed Right Sidebar */}
      <Sidebar />
    </div>
  );
}
