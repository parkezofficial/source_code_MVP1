/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 */

import { Platform } from 'react-native';


export const Colors = {
  light: {
    primary: '#AAF466',
    text: '#040404',
    background: '#ecececff',
    backgroundElement: '#fcfffbff',
    backgroundSelected: '#AAF466',
    textSecondary: '#666666',
    buttonSecondary: '#EFEFEF',
    buttonDark: '#67bb3dff',
    surface: '#FFFFFF',
    cobalt: '#2563EB',
    marine: '#1E3A8A',
    alabaster: '#F8FAFC',
    canvas: '#F8FAFC',
    sage: '#10B981',
    terra: '#EF4444',
    line: '#E2E8F0',
    softBlue: '#EBF2FE',
    mapGround: '#EEF3F7',
    mapRoad: '#FFFFFF',
  },
  dark: {
    primary: '#AAF466',
    text: '#FFFFFF',
    background: '#000000',
    backgroundElement: '#1C1C1C',
    backgroundSelected: '#AAF466',
    textSecondary: '#AAAAAA',
    buttonSecondary: '#1C1C1C',
    buttonDark: '#AAF466',
    surface: '#141414',
    cobalt: '#6094FA',
    marine: '#D6E0F5',
    alabaster: '#0E111B',
    canvas: '#0E111B',
    sage: '#1CC78E',
    terra: '#F85E56',
    line: 'rgba(255, 255, 255, 0.12)',
    softBlue: '#1E2438',
    mapGround: '#171C2C',
    mapRoad: '#293044',
  },
} as const;


export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;


export const Fonts = {
  heading: 'Manrope_700Bold',
  headingMedium: 'Manrope_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemiBold: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
  mono: 'monospace',
} as const;


export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  sm: 12,
  md: 16,
  card: 20,
  xl: 24,
  pill: 9999,
} as const;

export const TabularNums = {
  fontVariant: ['tabular-nums'] as const,
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
