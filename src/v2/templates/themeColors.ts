import type { StoreState } from '../../store';
import type { UiTheme } from '../../store/slices/ui';

/**
 * Colours a template takes when it's picked on v2: light marks on dark in dark
 * mode, the reverse in light mode. Only applied on a template click; the user
 * can recolour freely afterwards, and switching the theme never recolours a design.
 */
export const THEME_ARTWORK: Record<UiTheme, { backgroundColor: string; primaryColor: string }> = {
  light: { backgroundColor: '#f6f6f6', primaryColor: '#111111' },
  dark:  { backgroundColor: '#111111', primaryColor: '#f6f6f6' },
};

type ColourParts = Pick<StoreState, 'connectionStyle' | 'blobConfig' | 'mergeConfig'>;

/** Store fields that recolour the current design to the theme, including lines and blob/merge fills */
export function themeColours(theme: UiTheme, current: ColourParts): Partial<StoreState> {
  const { backgroundColor, primaryColor } = THEME_ARTWORK[theme];
  return {
    backgroundColor,
    primaryColor,
    gradient: [{ position: 0, color: backgroundColor }, { position: 1, color: primaryColor }],
    connectionStyle: { ...current.connectionStyle, color: primaryColor },
    blobConfig: { ...current.blobConfig, color: primaryColor },
    mergeConfig: { ...current.mergeConfig, color: primaryColor },
  };
}
