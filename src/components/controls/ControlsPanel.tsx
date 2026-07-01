import { useState } from 'react';
import { useStore } from '../../store';
import { ExportPanel } from '../export/ExportPanel';
import { GridControls } from './GridControls';
import { MarksControls } from './MarksControls';
import { RepeatControls } from './RepeatControls';
import { TransformControls } from './TransformControls';
import { FieldControls } from './FieldControls';
import { MotionControls } from './MotionControls';
import { TemplateSelector } from './TemplateSelector';
import { PresetLibrary } from './PresetLibrary';
import { ColorControls } from './ColorControls';
import { MaskControls } from './MaskControls';
import { FormulaControls } from './FormulaControls';
import { LassoControls } from './LassoControls';
import { SharePanel } from './SharePanel';
import { NetworkControls } from './NetworkControls';
import { TextControls } from './TextControls';
import { Separator } from '@/components/ui/separator';

export function ControlsPanel() {
  const [templateOpen, setTemplateOpen] = useState(false);
  const repeatMode = useStore((s) => s.repeatConfig.mode);

  return (
    <div className="flex-[35] flex flex-col bg-[#111111] border-l border-white/[0.06] overflow-y-auto min-w-0">
      <TemplateSelector open={templateOpen} onClose={() => setTemplateOpen(false)} />

      {/* Templates trigger */}
      <div className="px-4 py-3 border-b border-white/[0.06]">
        <button
          onClick={() => setTemplateOpen(true)}
          className="w-full flex items-center justify-between text-[11px] uppercase tracking-widest text-white/40 hover:text-white/70 transition-colors"
        >
          <span>Templates</span>
          <span>→</span>
        </button>
      </div>

      <div className="flex-1">

        {/* Grid */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Grid
          </h2>
          <GridControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Marks */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Marks
          </h2>
          <MarksControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Repeat */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Repeat
          </h2>
          <RepeatControls />
        </section>

        {/* Transform — only visible when repeat mode is active */}
        {repeatMode !== 'none' && (
          <>
            <Separator className="bg-white/[0.06]" />
            <section className="px-4 py-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
                Transform
              </h2>
              <TransformControls />
            </section>
          </>
        )}

        <Separator className="bg-white/[0.06]" />

        {/* Field */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Field
          </h2>
          <FieldControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Motion */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Motion
          </h2>
          <MotionControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Formula */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Formula
          </h2>
          <FormulaControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Presets */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Presets
          </h2>
          <PresetLibrary />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Color */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Color
          </h2>
          <ColorControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Mask */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Mask
          </h2>
          <MaskControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Share */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Share
          </h2>
          <SharePanel />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Lasso */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Lasso
          </h2>
          <LassoControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Network */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Network
          </h2>
          <NetworkControls />
        </section>

        <Separator className="bg-white/[0.06]" />

        {/* Text */}
        <section className="px-4 py-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40 mb-4">
            Text
          </h2>
          <TextControls />
        </section>

      </div>
      <ExportPanel />
    </div>
  );
}
