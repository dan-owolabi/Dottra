import { X } from 'lucide-react';
import { TemplateGallery } from '../components/left/TemplateGallery';
import { Dialog } from '../components/ui/complex/Dialog';
import { IconButton } from '../components/ui/primitives/IconButton';
import { NEW_PROJECT_URL } from './api';

/** Starts a new pattern from the chosen template (NewProject applies it and names the pattern after it) */
const fromTemplate = (id: string) => {
  window.location.href = `${NEW_PROJECT_URL}?template=${encodeURIComponent(id)}`;
};

/** The dashboard's template picker: the editor's template gallery in a dialog */
export function TemplatePicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="template-picker-title"
      className="w-[720px] h-[min(640px,80dvh)] flex flex-col gap-[12px] pt-[16px] px-[16px]"
    >
      <div className="flex items-center justify-between">
        <h2 id="template-picker-title" className="text-ds-heading text-ds-fg-strong">Templates</h2>
        <IconButton variant="ghost" aria-label="Close" icon={<X className="w-[14px] h-[14px]" strokeWidth={1.5} />} onClick={onClose} />
      </div>
      <TemplateGallery onPick={(t) => fromTemplate(t.id)} gridClassName="grid-cols-[repeat(auto-fill,minmax(132px,1fr))]" />
    </Dialog>
  );
}
