import type { ComponentType, ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Radii, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export type GlassEffectStyle = 'regular' | 'clear';

export interface GlassContainerProps extends Omit<ViewProps, 'style'> {
  children: ReactNode;
  /** Glass visual intensity on iOS 26+ Liquid Glass devices. Defaults to `'regular'`. */
  glassEffectStyle?: GlassEffectStyle;
  /** Whether to apply standard inner padding (`16px`). Defaults to `true`. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface ExpoGlassModule {
  GlassView?: ComponentType<
    ViewProps & {
      glassEffectStyle?: GlassEffectStyle;
      style?: StyleProp<ViewStyle>;
    }
  >;
  isLiquidGlassAvailable?: () => boolean;
}

/**
 * Lazily resolves `expo-glass-effect` so Android, Web, Jest, and Expo Go runtimes
 * never crash at import time when native liquid-glass bindings are unavailable.
 */
function resolveGlassView(): ExpoGlassModule['GlassView'] | null {
  if (Platform.OS !== 'ios') {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-glass-effect') as ExpoGlassModule;
    if (typeof mod.isLiquidGlassAvailable === 'function' && mod.isLiquidGlassAvailable() && mod.GlassView) {
      return mod.GlassView;
    }
  } catch {
    // Fallback to themed surface container when native module is absent.
  }

  return null;
}

const NativeGlassView = resolveGlassView();

/**
 * Frosted glass container for floating docks, map overlays, and highlight panels.
 * Uses native `expo-glass-effect` on supported iOS devices and falls back cleanly
 * to a themed surface card on Android, Web, and Expo Go.
 */
export function GlassContainer({
  children,
  glassEffectStyle = 'regular',
  padded = true,
  style,
  ...rest
}: GlassContainerProps) {
  const theme = useTheme();

  const containerStyle: StyleProp<ViewStyle> = [
    styles.container,
    { borderColor: theme.line },
    padded && styles.padded,
    style,
  ];

  if (NativeGlassView) {
    return (
      <NativeGlassView
        glassEffectStyle={glassEffectStyle}
        style={containerStyle}
        {...rest}
      >
        {children}
      </NativeGlassView>
    );
  }

  return (
    <View
      style={[
        containerStyle,
        { backgroundColor: theme.surface },
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radii.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.three,
  },
});
