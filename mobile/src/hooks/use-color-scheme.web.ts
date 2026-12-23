import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import { THEME_PREFERENCES } from '@/constants/ConstantsDomain';
import { useUiStore } from '@/store/ui.store';

function subscribe(onStoreChange: () => void) {
  const subscription = Appearance.addChangeListener(onStoreChange);
  return () => subscription.remove();
}

/**
 * Web-safe color scheme hook that respects the persisted Settings theme override.
 */
export function useColorScheme(): 'light' | 'dark' {
  // Match the server's fallback during hydration before reading the browser's color scheme.
  const systemScheme = useSyncExternalStore(subscribe, Appearance.getColorScheme, () => 'light');
  const themePreference = useUiStore((s) => s.themePreference);

  if (themePreference === THEME_PREFERENCES.LIGHT) return 'light';
  if (themePreference === THEME_PREFERENCES.DARK) return 'dark';
  return systemScheme === 'dark' ? 'dark' : 'light';
}
