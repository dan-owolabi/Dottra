import { useStore } from '../../../store';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { Field } from '../ui/layout/Field';
import { ColorPicker } from '../ui/primitives/ColorPicker';
import { SliderInput } from '../ui/primitives/Slider';
import { MarkColorPicker } from '../ui/complex/MarkColorPicker';
import { mixHex } from '../ui/complex/colorMath';
import { colorDefaults } from '../../../store/slices/color';
import type { ColorMappingMode } from '../../../store/slices/color';
import { IconColorMark, IconColorBg, IconBlur } from '../icons';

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

  // The store's starting gradient is black → white, unrelated to anything on screen. The first
  // switch to Gradient starts from the current mark colour and fades it most of the way
  // towards the background instead. A gradient you or a template set is left alone.
  const changeMode = (mode: ColorMappingMode) => {
    const untouched = gradient.length === colorDefaults.gradient.length
      && gradient.every((g, i) => g.color.toLowerCase() === colorDefaults.gradient[i]!.color);
    if (mode === 'field-gradient' && untouched) {
      setGradientEnds(primaryColor, mixHex(primaryColor, backgroundColor, 0.7));
    }
    setMappingMode(mode);
  };

  return (
    <SidebarSection title="Color">
      {/* Solid / Gradient / Palette is chosen inside the picker */}
      <Field label="Mark" icon={<IconColorMark className={ICON} />}>
        <MarkColorPicker
          className="w-full"
          mode={mappingMode}
          onMode={changeMode}
          solid={primaryColor}
          onSolid={setPrimaryColor}
          gradient={[gradientFrom, gradientTo]}
          onGradient={setGradientEnds}
          palette={paletteStops}
          onPalette={setPaletteStops}
        />
      </Field>

      <Field label="Background" icon={<IconColorBg className={ICON} />}>
        <ColorPicker className="w-full" label="Background" color={backgroundColor} onChange={setBackgroundColor} />
      </Field>

      {/* Blur is a CSS filter on the canvas; Performance mode turns it off. v2 has no glow */}
      <div className={isPerf ? "w-full flex flex-col gap-[8px] opacity-40 pointer-events-none" : "w-full flex flex-col gap-[8px]"} inert={isPerf}>
        <Field label="Blur" icon={<IconBlur className={ICON} />}>
          <SliderInput className="w-full" aria-label="Blur" value={blurAmount} min={0} max={10} step={0.5} suffix="px" onChange={setBlurAmount} />
        </Field>
      </div>

    </SidebarSection>
  );
}
