export type TemplateId =
  | 'grid'
  | 'radial'
  | 'diagonal'
  | 'checkerboard'
  | 'spiral'
  | null;

export interface TemplateSlice {
  activeTemplate: TemplateId;
  setActiveTemplate: (id: TemplateId) => void;
}

export const templateDefaults = {
  activeTemplate: null as TemplateId,
};
