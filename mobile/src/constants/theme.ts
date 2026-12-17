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

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
