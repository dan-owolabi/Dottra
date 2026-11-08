// v2 template gallery grouping. Template data only has category A/B, so the
// chips use this id → group map.

export type TemplateGroup = 'all' | 'blank' | 'flow' | 'radial' | 'network' | 'text';

export const TEMPLATE_GROUPS: { value: TemplateGroup; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'blank', label: 'Blank' },
  { value: 'flow', label: 'Flow' },
  { value: 'radial', label: 'Radial' },
  { value: 'network', label: 'Network' },
  { value: 'text', label: 'Text' },
];

// Not offered in v2 (still in the shared template data, so v1 keeps them)
export const HIDDEN_TEMPLATES = new Set([
  'blob-liquid',        // Liquid Cells
  'blob-flow',          // Path Flow
  'blob-bridges',       // Dot Bridges
  'merge-dot-bridges',  // Merged Dot Bridges
  'merge-breathing',    // Breathing Lattice
  'wave-stripes',
  'turbulence-flow',
  'text-motif-overlay', // Motif Overlay
  'row-echo',
]);

export const GROUP_BY_TEMPLATE: Record<string, Exclude<TemplateGroup, 'all'>> = {
  'backdrop-ripple': 'radial',
  'backdrop-flow': 'flow',
  'backdrop-radar': 'radial',
  'backdrop-scan': 'flow',
  'backdrop-clouds': 'flow',
  'backdrop-lattice': 'radial',
  'dot-grid': 'blank',
  'pixel-grid': 'blank',
  'dash-grid': 'blank',
  'triangle-grid': 'blank',
  'diamond-grid': 'blank',
  'flow-field-dashes': 'flow',
  'noise-flow-dashes': 'flow',
  'noise-halftone': 'flow',
  'stem-bars': 'flow',
  'radial-dash-rings': 'radial',
  'radial-burst': 'radial',
  'grid-flow': 'network',
  'node-network': 'network',
  'merge-square-net': 'network',
  'text-bold-m': 'text',
};
