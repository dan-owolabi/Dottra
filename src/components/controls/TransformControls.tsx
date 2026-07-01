import { useStore } from '../../store';
import type { TransformSource, TransformProperty, TransformConfig } from '../../core/transform';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const SOURCES: { source: TransformSource; label: string }[] = [
  { source: 'constant', label: 'Fixed'  },
  { source: 'index',    label: 'Index'  },
  { source: 'distance', label: 'Field'  },
  { source: 'angle',    label: 'Angle'  },
  { source: 'noise',    label: 'Noise'  },
  { source: 'x',        label: 'X'      },
  { source: 'y',        label: 'Y'      },
];

type PropKey = keyof TransformConfig;

const PROPS: { key: PropKey; label: string }[] = [
  { key: 'scale',     label: 'Scale'     },
  { key: 'rotation',  label: 'Rotation'  },
  { key: 'length',    label: 'Length'    },
  { key: 'thickness', label: 'Thickness' },
  { key: 'opacity',   label: 'Opacity'   },
  { key: 'color',     label: 'Color'     },
  { key: 'offsetX',   label: 'Offset X'  },
  { key: 'offsetY',   label: 'Offset Y'  },
];

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
      {children}
    </Label>
  );
}

function PropRow({
  label,
  prop,
  onChange,
}: {
  label: string;
  prop: TransformProperty;
  onChange: (patch: Partial<TransformProperty>) => void;
}) {
  const isConstant = prop.source === 'constant';
  return (
    <div className="space-y-1.5">
      <ControlLabel>{label}</ControlLabel>
      {/* Source buttons */}
      <div className="flex flex-wrap gap-1">
        {SOURCES.map(({ source, label: sl }) => (
          <Button
            key={source}
            size="xs"
            variant="outline"
            onClick={() => onChange({ source })}
            className={
              prop.source === source
                ? 'border-white/40 bg-white/15 text-white capitalize'
                : 'border-white/10 bg-transparent text-white/40 hover:text-white capitalize'
            }
          >
            {sl}
          </Button>
        ))}
      </div>
      {/* Min/max — min only when constant, both otherwise */}
      <div className="flex gap-2">
        <div className="flex-1 space-y-0.5">
          <span className="text-[10px] text-white/30 uppercase tracking-widest">
            {isConstant ? 'Value' : 'Min'}
          </span>
          <Input
            type="number"
            step="0.01"
            value={prop.min}
            onChange={(e) => onChange({ min: parseFloat(e.target.value) || 0 })}
            className="h-6 text-xs bg-white/5 border-white/10 text-white/70 px-1.5"
          />
        </div>
        {!isConstant && (
          <div className="flex-1 space-y-0.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Max</span>
            <Input
              type="number"
              step="0.01"
              value={prop.max}
              onChange={(e) => onChange({ max: parseFloat(e.target.value) || 0 })}
              className="h-6 text-xs bg-white/5 border-white/10 text-white/70 px-1.5"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function TransformControls() {
  const transformConfig    = useStore((s) => s.transformConfig);
  const setTransformConfig = useStore((s) => s.setTransformConfig);

  function update(key: PropKey, patch: Partial<TransformProperty>) {
    setTransformConfig({
      [key]: { ...transformConfig[key], ...patch },
    });
  }

  return (
    <div className="space-y-4">
      {PROPS.map(({ key, label }) => (
        <PropRow
          key={key}
          label={label}
          prop={transformConfig[key]}
          onChange={(patch) => update(key, patch)}
        />
      ))}
    </div>
  );
}
