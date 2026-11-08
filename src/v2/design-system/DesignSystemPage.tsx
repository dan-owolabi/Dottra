import { useState, type ReactNode } from 'react';
import { Maximize, Minus, Plus, RotateCcw, Sun, Trash2, Download, Upload } from 'lucide-react';
import { Button } from '../components/ui/primitives/Button';
import { IconButton } from '../components/ui/primitives/IconButton';
import { Avatar } from '../components/ui/primitives/Avatar';

// One seed per avatar gradient, in token order (ds-avatar-1 … 8)
const AVATAR_SAMPLES = ['Kai', 'Cy', 'Hal', 'Ada', 'Oz', 'Eve', 'Bo', 'Ezra'];
import { Input } from '../components/ui/primitives/Input';
import { TextArea } from '../components/ui/primitives/TextArea';
import { SegmentedControl } from '../components/ui/primitives/SegmentedControl';
import { Toggle } from '../components/ui/primitives/Toggle';
import { SliderInput } from '../components/ui/primitives/Slider';
import { NumberInput } from '../components/ui/primitives/NumberInput';
import { ColorPicker } from '../components/ui/primitives/ColorPicker';
import { ListDropdown } from '../components/ui/primitives/Dropdown';
import { CopyButton } from '../components/ui/primitives/CopyButton';
import { FileButton } from '../components/ui/primitives/FileButton';
import { Field } from '../components/ui/layout/Field';
import { SidebarSection } from '../components/ui/layout/SidebarSection';
import { ThumbnailCard } from '../components/ui/complex/ThumbnailCard';
import { Toolbar } from '../components/ui/complex/Toolbar';
import { Divider } from '../components/ui/primitives/Divider';
import { MarkColorPicker } from '../components/ui/complex/MarkColorPicker';
import type { ColorMappingMode } from '../../store/slices/color';
import { IconSize, IconOpacity } from '../components/icons';
import { TooltipLayer } from '../components/ui/complex/Tooltip';

// Living reference for the v2 design system. Route: /v2/design-system

const COLOR_TOKENS = [
  'canvas', 'surface', 'control', 'control-strong', 'control-active', 'hairline', 'border-strong',
  'fg-strong', 'fg', 'fg-muted', 'fg-subtle', 'accent', 'accent-hover', 'toggle-on', 'danger',
];
const POPOVER_TOKENS = ['popover', 'popover-control', 'popover-active', 'popover-fg', 'popover-fg-muted', 'popover-danger'];
const TYPE_TOKENS: [string, string][] = [
  ['ds-hero', '56 / landing headline'], ['ds-display', '32 / page statement'], ['ds-heading', '15 / heading'], ['ds-label', '13.5 / field label'], ['ds-field', '12.5 / field value'],
  ['ds-title', '12.5 / section title'], ['ds-ui', '12 / buttons, segments, menus'], ['ds-value', '11.5 / numbers'],
  ['ds-caption', '10 / captions'],
];
const RADII = ['ds-chip', 'ds-icon', 'ds-segment', 'ds-control', 'ds-card', 'ds-popover'];
const SHADOWS = ['ds-segment', 'ds-popover', 'ds-raised', 'ds-accent-ring'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-[12px]">
      <h2 className="text-ds-title text-ds-fg-subtle">{title}</h2>
      {children}
    </section>
  );
}

function Gallery() {
  const [seg, setSeg] = useState<'fixed' | 'field'>('fixed');
  const [on, setOn] = useState(true);
  const [slider, setSlider] = useState(60);
  const [num, setNum] = useState(20);
  const [color, setColor] = useState('#ff4800');
  const [grad, setGrad] = useState<[string, string]>(['#111111', '#ff4800']);
  const [colorMode, setColorMode] = useState<ColorMappingMode>('solid');
  const [palette, setPalette] = useState(['#3b82f6', '#8b5cf6', '#ec4899']);
  const [menu, setMenu] = useState('pulse');
  const [zoom, setZoom] = useState(100);
  const [selected, setSelected] = useState(0);

  return (
    <div className="flex flex-col gap-[28px]">
      <Section title="Buttons">
        <div className="flex flex-wrap gap-[8px]">
          <Button variant="accent">Accent</Button>
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm" icon={<Upload className="w-[12px] h-[12px]" strokeWidth={1.5} />}>Small</Button>
          <IconButton aria-label="Download" icon={<Download className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <IconButton variant="ghost" aria-label="Delete" icon={<Trash2 className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <CopyButton getText={() => 'Dottra'}>Copy</CopyButton>
          <FileButton accept="image/*" onFile={() => {}}>Choose image…</FileButton>
        </div>
      </Section>

      <Section title="Avatar">
        <div className="flex flex-col gap-[8px]">
          <div className="flex items-center gap-[8px]">
            {AVATAR_SAMPLES.map((n) => <Avatar key={n} size="lg" seed={n} />)}
          </div>
          <div className="flex items-center gap-[8px]">
            {AVATAR_SAMPLES.map((n) => <Avatar key={n} seed={n} />)}
          </div>
        </div>
      </Section>

      <Section title="Inputs">
        <div className="flex flex-col gap-[8px] w-[306px]">
          <Input placeholder="Preset name" />
          <TextArea placeholder="Type here…" />
        </div>
      </Section>

      <Section title="Sidebar fields">
        <div className="w-[306px]">
          <SidebarSection title="Section" action={<Toggle aria-label="Section" checked={on} onChange={setOn} />}>
            <Field label="Mode" icon={<IconSize className="w-[14px] h-[14px]" />}>
              <SegmentedControl className="w-full" value={seg} onChange={setSeg} options={[{ label: 'Fixed', value: 'fixed' }, { label: 'Field', value: 'field' }]} />
            </Field>
            <Field label="Size" icon={<IconSize className="w-[14px] h-[14px]" />}>
              <SliderInput className="w-full" value={slider} min={0} max={100} onChange={setSlider} />
            </Field>
            <Field label="Cells" icon={<IconOpacity className="w-[14px] h-[14px]" />}>
              <NumberInput className="w-full" value={num} onChange={setNum} suffix="R" />
            </Field>
            <Field label="Mark" icon={<IconOpacity className="w-[14px] h-[14px]" />}>
              <ColorPicker className="w-full" color={color} onChange={setColor} />
            </Field>
            <Field label="Type" icon={<IconOpacity className="w-[14px] h-[14px]" />}>
              <ListDropdown className="w-full" value={menu} onChange={setMenu} options={[
                { label: 'Pulse', value: 'pulse', icon: <span className="w-[6px] h-[6px] rounded-full bg-current" /> },
                { label: 'Wave', value: 'wave', icon: <span className="w-[6px] h-[6px] rounded-full bg-current" /> },
              ]} />
            </Field>
            <Field label="Mark" icon={<IconOpacity className="w-[14px] h-[14px]" />}>
              <MarkColorPicker
                className="w-full"
                mode={colorMode} onMode={setColorMode}
                solid={color} onSolid={setColor}
                gradient={grad} onGradient={(a, b) => setGrad([a, b])}
                palette={palette} onPalette={setPalette}
              />
            </Field>
          </SidebarSection>
        </div>
      </Section>

      <Section title="Thumbnail cards">
        <div className="w-[306px] flex flex-col gap-[12px]">
          <div className="grid grid-cols-2 gap-[4px]">
            {['Dot Grid', 'Radial Burst'].map((t, i) => (
              <ThumbnailCard key={t} title={t} meta={i ? 'Pattern' : 'Blank'} selected={selected === i} onClick={() => setSelected(i)}
                actions={<IconButton size="sm" variant="secondary" aria-label="Delete" icon={<Trash2 className="w-[12px] h-[12px]" strokeWidth={1.5} />} />} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Toolbar">
        <Toolbar aria-label="Canvas" className="self-start">
          <IconButton variant="ghost" aria-label="Zoom out" icon={<Minus className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <SliderInput className="w-[150px]" value={zoom} min={10} max={1000} suffix="%" onChange={setZoom} />
          <IconButton variant="ghost" aria-label="Zoom in" icon={<Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <Divider orientation="vertical" className="h-[20px] mx-[2px]" />
          <IconButton variant="ghost" aria-label="Fit" icon={<Maximize className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <IconButton variant="ghost" aria-label="Reset" icon={<RotateCcw className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
          <Divider orientation="vertical" className="h-[20px] mx-[2px]" />
          <span className="px-[4px] text-ds-ui text-ds-fg-muted">Standard</span>
          <IconButton variant="ghost" aria-label="Theme" icon={<Sun className="w-[14px] h-[14px]" strokeWidth={1.5} />} />
        </Toolbar>
      </Section>

      <Section title="Popover (inverse surface)">
        <div className="w-[306px] bg-ds-popover rounded-ds-popover p-[10px] border border-ds-popover-active shadow-ds-popover flex flex-col gap-[12px]">
          <Field label="Type" theme="dark" icon={<IconSize className="w-[13px] h-[13px]" />}>
            <SegmentedControl className="w-full" theme="dark" value={seg} onChange={setSeg} options={[{ label: 'Static', value: 'fixed' }, { label: 'Animated', value: 'field' }]} />
          </Field>
          <Field label="Width" theme="dark" icon={<IconSize className="w-[13px] h-[13px]" />}>
            <NumberInput className="w-full" theme="dark" value={1500} onChange={() => {}} suffix="px" />
          </Field>
        </div>
      </Section>
    </div>
  );
}

function Tokens() {
  return (
    <div className="flex flex-col gap-[28px]">
      <Section title="Colour">
        <div className="grid grid-cols-3 gap-[8px]">
          {COLOR_TOKENS.map((t) => (
            <div key={t} className="flex items-center gap-[8px]">
              <span className="w-[28px] h-[28px] rounded-ds-control border border-ds-hairline shrink-0" style={{ background: `var(--ds-${t})` }} />
              <code className="text-ds-value text-ds-fg-muted">{t}</code>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-[8px] pt-[8px]">
          {POPOVER_TOKENS.map((t) => (
            <div key={t} className="flex items-center gap-[8px]">
              <span className="w-[28px] h-[28px] rounded-ds-control border border-ds-hairline shrink-0" style={{ background: `var(--ds-${t})` }} />
              <code className="text-ds-value text-ds-fg-muted">{t}</code>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Type">
        {TYPE_TOKENS.map(([cls, note]) => (
          <div key={cls} className="flex items-baseline gap-[12px]">
            <span className={`text-${cls} text-ds-fg w-[220px]`}>Grid motion editor</span>
            <code className="text-ds-value text-ds-fg-subtle">text-{cls} · {note}</code>
          </div>
        ))}
      </Section>
      <Section title="Radius + elevation">
        <div className="flex flex-wrap gap-[12px]">
          {RADII.map((r) => (
            <div key={r} className="flex flex-col items-center gap-[4px]">
              <span className={`w-[48px] h-[48px] bg-ds-control-strong rounded-${r}`} />
              <code className="text-ds-caption text-ds-fg-subtle">{r}</code>
            </div>
          ))}
          {SHADOWS.map((s) => (
            <div key={s} className="flex flex-col items-center gap-[4px]">
              <span className={`w-[48px] h-[48px] bg-ds-surface rounded-ds-control shadow-${s}`} />
              <code className="text-ds-caption text-ds-fg-subtle">{s}</code>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="flex h-screen w-screen overflow-auto">
      {(['light', 'dark'] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="v2-root flex-1 min-w-[560px] bg-ds-surface text-ds-fg px-[32px] py-[28px] flex flex-col gap-[32px]">
          <header className="flex flex-col gap-[4px]">
            <h1 className="text-ds-heading text-ds-fg-strong font-medium">Dottra v2 design system</h1>
            <p className="text-ds-field text-ds-fg-muted">{theme === 'light' ? 'Light' : 'Dark'} theme · tokens in src/v2/design-system/tokens.css</p>
          </header>
          <Tokens />
          <Gallery />
          {/* Needs a .v2-root for its tokens; one layer serves both columns */}
          {theme === 'light' && <TooltipLayer />}
        </div>
      ))}
    </div>
  );
}
