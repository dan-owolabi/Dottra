import { CanvasPanel } from './components/canvas/CanvasPanel';
import { ControlsPanel } from './components/controls/ControlsPanel';

export default function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-950 text-white">
      <CanvasPanel />
      <ControlsPanel />
    </div>
  );
}
