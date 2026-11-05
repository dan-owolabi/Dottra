import { useStore } from '../../../store';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { Field } from '../ui/layout/Field';
import { ColorPicker } from '../ui/primitives/ColorPicker';
import { SliderInput } from '../ui/primitives/Slider';
import { Toggle } from '../ui/primitives/Toggle';
import { MarkColorPicker } from '../ui/complex/MarkColorPicker';
import { IconColorMark, IconColorBg, IconOpacity } from '../icons';

const ICON = "w-[14px] h-[14px]";

export function ColorControlsV2() {
  const mappingMode = useStore((s) => s.mappingMode);
  const setMappingMode = useStore((s) => s.setMappingMode);
  const primaryColor = useStore((s) => s.primaryColor);
  const setPrimaryColor = useStore((s) => s.setPrimaryColor);
  const backgroundColor = useStore((s) => s.backgroundColor);
  const setBackgroundColor = useStore((s) => s.setBackgroundColor);
  const gradient = useStore((s) => s.gradient);
  const setGradient = useStore((s) => s.setGradient);
  const paletteStops = useStore((s) => s.paletteStops);
  const setPaletteStops = useStore((s) => s.setPaletteStops);
  const glowEnabled = useStore((s) => s.glowEnabled);
  const setGlowEnabled = useStore((s) => s.setGlowEnabled);
  const glowStrength = useStore((s) => s.glowStrength);
  const setGlowStrength = useStore((s) => s.setGlowStrength);
  const blurAmount = useStore((s) => s.blurAmount);
  const setBlurAmount = useStore((s) => s.setBlurAmount);
  const isPerf = useStore((s) => s.rendererMode === 'performance');

  // Only the first and last stops are rendered; keep any middle stops untouched
  const gradientFrom = gradient[0]?.color ?? '#000000';
  const gradientTo = gradient[gradient.length - 1]?.color ?? '#ffffff';
  const setGradientEnds = (from: string, to: string) => {
    const next = gradient.length >= 2 ? [...gradient] : [{ position: 0, color: from }, { position: 1, color: to }];
    next[0] = { ...next[0]!, color: from };
    next[next.length - 1] = { ...next[next.length - 1]!, color: to };
    setGradient(next);
  };

  return (
    <SidebarSection title="Color">
      {/* Solid / Gradient / Palette is chosen inside the picker */}
      <Field label="Mark" icon={<IconColorMark className={ICON} />}>
        <MarkColorPicker
          className="w-full"
          mode={mappingMode}
          onMode={setMappingMode}
          solid={primaryColor}
          onSolid={setPrimaryColor}
          gradient={[gradientFrom, gradientTo]}
          onGradient={setGradientEnds}
          palette={paletteStops}
          onPalette={setPaletteStops}
        />
      </Field>

      <Field label="Background" icon={<IconColorBg className={ICON} />}>
        <ColorPicker className="w-full" color={backgroundColor} onChange={setBackgroundColor} />
      </Field>

      {/* Effects are CSS filters on the canvas; Performance mode turns them off */}
      <div className={isPerf ? "w-full flex flex-col gap-[8px] opacity-40 pointer-events-none" : "w-full flex flex-col gap-[8px]"} inert={isPerf}>
        <Field label="Glow" icon={<IconOpacity className={ICON} />}>
          <div className="flex w-full justify-end">
            <Toggle aria-label="Glow" checked={glowEnabled} onChange={setGlowEnabled} />
          </div>
        </Field>
        {glowEnabled && (
          <Field label="Strength" icon={<IconOpacity className={ICON} />}>
            <SliderInput className="w-full" aria-label="Glow strength" value={glowStrength} min={1} max={20} step={0.5} suffix="px" onChange={setGlowStrength} />
          </Field>
        )}
        <Field label="Blur" icon={<IconOpacity className={ICON} />}>
          <SliderInput className="w-full" aria-label="Blur" value={blurAmount} min={0} max={10} step={0.5} suffix="px" onChange={setBlurAmount} />
        </Field>
      </div>

    </SidebarSection>
  );
}
