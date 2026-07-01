import { useStore } from '../../store';
import { Label } from '@/components/ui/label';

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
      {children}
    </Label>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-1 rounded text-[11px] font-medium transition-colors ${
        active
          ? 'bg-white/15 text-white'
          : 'text-white/40 hover:text-white/70 hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  );
}

export function NetworkControls() {
  const connections            = useStore((s) => s.connections);
  const connectionStyle        = useStore((s) => s.connectionStyle);
  const connectMode            = useStore((s) => s.connectMode);
  const connectionAwareRotation = useStore((s) => s.connectionAwareRotation);
  const activeCells            = useStore((s) => s.activeCells);

  const blobConfig             = useStore((s) => s.blobConfig);
  const mergeConfig            = useStore((s) => s.mergeConfig);

  const setConnectionStyle         = useStore((s) => s.setConnectionStyle);
  const setConnectMode             = useStore((s) => s.setConnectMode);
  const clearConnections           = useStore((s) => s.clearConnections);
  const autoConnect                = useStore((s) => s.autoConnect);
  const setConnectionAwareRotation = useStore((s) => s.setConnectionAwareRotation);
  const setBlobConfig              = useStore((s) => s.setBlobConfig);
  const setMergeConfig             = useStore((s) => s.setMergeConfig);

  function handleAutoConnect() {
    const activeIds = Object.keys(activeCells).filter((id) => activeCells[id] === true);
    autoConnect(activeIds);
  }

  function handleClearConnections() {
    clearConnections();
    if (connectMode !== 'off') setConnectMode('off');
  }

  return (
    <div className="space-y-3">
      {/* Connect / Disconnect mode buttons */}
      <div className="space-y-1.5">
        <ControlLabel>Mode</ControlLabel>
        <div className="flex gap-1">
          <ModeButton
            active={connectMode === 'off'}
            onClick={() => setConnectMode('off')}
          >
            Off
          </ModeButton>
          <ModeButton
            active={connectMode === 'connect'}
            onClick={() => setConnectMode(connectMode === 'connect' ? 'off' : 'connect')}
          >
            Connect
          </ModeButton>
          <ModeButton
            active={connectMode === 'disconnect'}
            onClick={() => setConnectMode(connectMode === 'disconnect' ? 'off' : 'disconnect')}
          >
            Remove
          </ModeButton>
        </div>
      </div>

      {/* Auto-connect + Clear */}
      <div className="flex gap-1">
        <button
          onClick={handleAutoConnect}
          className="flex-1 py-1.5 rounded text-[11px] font-medium text-white/60 hover:text-white hover:bg-white/10 transition-colors border border-white/10"
        >
          Auto-connect
        </button>
        <button
          onClick={handleClearConnections}
          disabled={connections.length === 0}
          className="flex-1 py-1.5 rounded text-[11px] font-medium text-white/60 hover:text-white hover:bg-white/10 transition-colors border border-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Clear all
        </button>
      </div>

      {/* Connection count */}
      <div className="flex items-center justify-between">
        <ControlLabel>Connections</ControlLabel>
        <span className="text-xs text-white/50 tabular-nums">{connections.length}</span>
      </div>

      {/* Line style */}
      <div className="space-y-1.5">
        <ControlLabel>Line style</ControlLabel>
        <div className="flex gap-1">
          <ModeButton
            active={connectionStyle.lineStyle === 'solid'}
            onClick={() => setConnectionStyle({ lineStyle: 'solid' })}
          >
            Solid
          </ModeButton>
          <ModeButton
            active={connectionStyle.lineStyle === 'dashed'}
            onClick={() => setConnectionStyle({ lineStyle: 'dashed' })}
          >
            Dashed
          </ModeButton>
        </div>
      </div>

      {/* Arrow toggle */}
      <div className="flex items-center justify-between">
        <ControlLabel>Arrow</ControlLabel>
        <button
          onClick={() => setConnectionStyle({ arrow: !connectionStyle.arrow })}
          className={`w-10 h-5 rounded-full transition-colors ${
            connectionStyle.arrow ? 'bg-white/30' : 'bg-white/10'
          }`}
        >
          <span
            className={`block w-4 h-4 rounded-full bg-white/80 transition-transform mx-0.5 ${
              connectionStyle.arrow ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Opacity */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <ControlLabel>Opacity</ControlLabel>
          <span className="text-xs text-white/50 tabular-nums">
            {Math.round(connectionStyle.opacity * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={connectionStyle.opacity}
          onChange={(e) => setConnectionStyle({ opacity: parseFloat(e.target.value) })}
          className="w-full cursor-pointer accent-white"
        />
      </div>

      {/* Thickness */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <ControlLabel>Thickness</ControlLabel>
          <span className="text-xs text-white/50 tabular-nums">{connectionStyle.thickness}px</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={8}
          step={0.5}
          value={connectionStyle.thickness}
          onChange={(e) => setConnectionStyle({ thickness: parseFloat(e.target.value) })}
          className="w-full cursor-pointer accent-white"
        />
      </div>

      {/* Color */}
      <div className="flex items-center justify-between">
        <ControlLabel>Color</ControlLabel>
        <input
          type="color"
          value={connectionStyle.color}
          onChange={(e) => setConnectionStyle({ color: e.target.value })}
          className="w-8 h-6 rounded cursor-pointer border border-white/20 bg-transparent"
        />
      </div>

      {/* Connection-aware rotation */}
      <div className="flex items-center justify-between">
        <ControlLabel>Align to connections</ControlLabel>
        <button
          onClick={() => setConnectionAwareRotation(!connectionAwareRotation)}
          className={`w-10 h-5 rounded-full transition-colors ${
            connectionAwareRotation ? 'bg-white/30' : 'bg-white/10'
          }`}
        >
          <span
            className={`block w-4 h-4 rounded-full bg-white/80 transition-transform mx-0.5 ${
              connectionAwareRotation ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* ── Blob Mode ─────────────────────────────────────────────────────── */}
      <div className="pt-1 border-t border-white/[0.06]" />

      {/* Blob toggle */}
      <div className="flex items-center justify-between">
        <ControlLabel>Blob mode</ControlLabel>
        <button
          onClick={() => setBlobConfig({ enabled: !blobConfig.enabled })}
          className={`w-10 h-5 rounded-full transition-colors ${
            blobConfig.enabled ? 'bg-white/30' : 'bg-white/10'
          }`}
        >
          <span
            className={`block w-4 h-4 rounded-full bg-white/80 transition-transform mx-0.5 ${
              blobConfig.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {blobConfig.enabled && (
        <>
          {/* Blob radius */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <ControlLabel>Blob radius</ControlLabel>
              <span className="text-xs text-white/50 tabular-nums">{blobConfig.blobRadius.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.5}
              step={0.05}
              value={blobConfig.blobRadius}
              onChange={(e) => setBlobConfig({ blobRadius: parseFloat(e.target.value) })}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Blur amount */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <ControlLabel>Blur amount</ControlLabel>
              <span className="text-xs text-white/50 tabular-nums">{blobConfig.blurAmount.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={blobConfig.blurAmount}
              onChange={(e) => setBlobConfig({ blurAmount: parseFloat(e.target.value) })}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Blob color */}
          <div className="flex items-center justify-between">
            <ControlLabel>Color</ControlLabel>
            <input
              type="color"
              value={blobConfig.color}
              onChange={(e) => setBlobConfig({ color: e.target.value })}
              className="w-8 h-6 rounded cursor-pointer border border-white/20 bg-transparent"
            />
          </div>
        </>
      )}

      {/* ── Merge Mode ─────────────────────────────────────────────────────── */}
      <div className="pt-1 border-t border-white/[0.06]" />

      {/* Merge toggle */}
      <div className="flex items-center justify-between">
        <div>
          <ControlLabel>Merge mode</ControlLabel>
          <p className="text-[10px] text-white/25 mt-0.5">Connected cells only</p>
        </div>
        <button
          onClick={() => setMergeConfig({ enabled: !mergeConfig.enabled })}
          className={`w-10 h-5 rounded-full transition-colors ${
            mergeConfig.enabled ? 'bg-white/30' : 'bg-white/10'
          }`}
        >
          <span
            className={`block w-4 h-4 rounded-full bg-white/80 transition-transform mx-0.5 ${
              mergeConfig.enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {mergeConfig.enabled && (
        <>
          {/* Merge blob radius */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <ControlLabel>Blob radius</ControlLabel>
              <span className="text-xs text-white/50 tabular-nums">{mergeConfig.blobRadius.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.5}
              step={0.05}
              value={mergeConfig.blobRadius}
              onChange={(e) => setMergeConfig({ blobRadius: parseFloat(e.target.value) })}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Merge blur amount */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <ControlLabel>Blur amount</ControlLabel>
              <span className="text-xs text-white/50 tabular-nums">{mergeConfig.blurAmount.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.8}
              step={0.01}
              value={mergeConfig.blurAmount}
              onChange={(e) => setMergeConfig({ blurAmount: parseFloat(e.target.value) })}
              className="w-full cursor-pointer accent-white"
            />
          </div>

          {/* Merge color */}
          <div className="flex items-center justify-between">
            <ControlLabel>Color</ControlLabel>
            <input
              type="color"
              value={mergeConfig.color}
              onChange={(e) => setMergeConfig({ color: e.target.value })}
              className="w-8 h-6 rounded cursor-pointer border border-white/20 bg-transparent"
            />
          </div>
        </>
      )}
    </div>
  );
}
