import { useColorScheme as useSystemColorScheme } from 'react-native';

import { THEME_PREFERENCES } from '@/constants/ConstantsDomain';
import { useUiStore } from '@/store/ui.store';

/**
 * Resolves the active color scheme by honoring the user's Settings theme
 * override (`light` / `dark`) and falling back to the OS scheme when `system`.
 */
export function useColorScheme(): 'light' | 'dark' {
  const systemScheme = useSystemColorScheme();
  const themePreference = useUiStore((s) => s.themePreference);

  if (themePreference === THEME_PREFERENCES.LIGHT) return 'light';
  if (themePreference === THEME_PREFERENCES.DARK) return 'dark';
  return systemScheme === 'dark' ? 'dark' : 'light';
}
