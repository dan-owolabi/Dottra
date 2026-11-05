// Editor chrome preferences (v2). Not part of the design — never saved in presets or share links.

export type UiTheme = 'light' | 'dark';

export interface UiSlice {
  uiTheme: UiTheme;
  setUiTheme: (theme: UiTheme) => void;
}

export const UI_THEME_STORAGE_KEY = 'gridmotion-v2-theme';

export const uiDefaults: Pick<UiSlice, 'uiTheme'> = {
  uiTheme: 'light',
};
