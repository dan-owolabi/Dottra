export interface FormulaSlice {
  formulaMode: boolean;
  scaleFormula: string;
  opacityFormula: string;
  rotationFormula: string;
  delayFormula: string;
  slowFormulaWarning: string | null;
  setFormulaMode: (v: boolean) => void;
  setScaleFormula: (v: string) => void;
  setOpacityFormula: (v: string) => void;
  setRotationFormula: (v: string) => void;
  setDelayFormula: (v: string) => void;
  setSlowFormulaWarning: (v: string | null) => void;
}

export const formulaDefaults = {
  formulaMode: false as boolean,
  scaleFormula: '',
  opacityFormula: '',
  rotationFormula: '',
  delayFormula: '',
  slowFormulaWarning: null as string | null,
};
