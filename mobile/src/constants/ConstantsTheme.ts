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
    onPrimary: '#040404',
    onDark: '#FFFFFF',
    onDarkMuted: '#BDBDBD',
    darkCard: '#040404',
    chipActiveBg: '#0B3B2B',
    chipActiveText: '#FFFFFF',
    danger: '#EF4444',
    /** Solid red fill for destructive buttons (`AppButton` `danger` tone) supporting white `onDark` text. */
    dangerButton: '#DC2626',
    dangerText: '#DC2626',
    dangerDark: '#991B1B',
    dangerBg: '#FEF2F2',
    dangerBorder: '#FECACA',
    success: '#16A34A',
    successDark: '#166534',
    successMuted: '#15803D',
    successBg: '#ECFDF5',
    successPillBg: '#DCFCE7',
    successBorder: '#86EFAC',
    warningBg: '#FEF3C7',
    warningText: '#92400E',
    infoBg: '#DBEAFE',
    infoText: '#1E40AF',
    star: '#F59E0B',
    googleBlue: '#4285F4',
    shadow: '#000000',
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
    switchTrackOff: '#D4D4D8',
    switchTrackBorderOff: '#A1A1AA',
    switchThumbOff: '#FFFFFF',
    switchThumbOn: '#040404',
    /** Theme-aware timer surface tokens (Soft Mint-Lime in Light Mode). */
    timerBg: '#F3FCEB',
    timerBorder: '#C8F1A0',
    timerAccent: '#14532D',
    timerProgress: '#16A34A',
    timerText: '#040404',
    timerMuted: '#4B5E52',
    timerTrack: '#DCF5C4',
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
    onPrimary: '#040404',
    onDark: '#FFFFFF',
    onDarkMuted: '#AAAAAA',
    darkCard: '#141414',
    chipActiveBg: '#AAF466',
    chipActiveText: '#040404',
    danger: '#F87171',
    /** Solid red fill for destructive buttons (`AppButton` `danger` tone) supporting white `onDark` text. */
    dangerButton: '#DC2626',
    dangerText: '#FCA5A5',
    dangerDark: '#FECACA',
    dangerBg: '#2A1215',
    dangerBorder: '#7F1D1D',
    success: '#4ADE80',
    successDark: '#86EFAC',
    successMuted: '#4ADE80',
    successBg: '#0F291E',
    successPillBg: '#143326',
    successBorder: '#166534',
    warningBg: '#332409',
    warningText: '#FCD34D',
    infoBg: '#172554',
    infoText: '#93C5FD',
    star: '#FBBF24',
    googleBlue: '#4285F4',
    shadow: '#000000',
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
    switchTrackOff: '#27272A',
    switchTrackBorderOff: '#71717A',
    switchThumbOff: '#F4F4F5',
    switchThumbOn: '#040404',
    /** Theme-aware live-session timer tokens (Original dark surface + lime accent in Dark Mode). */
    timerBg: '#141414',
    timerBorder: '#AAF466',
    timerAccent: '#AAF466',
    timerProgress: '#AAF466',
    timerText: '#FFFFFF',
    timerMuted: '#AAAAAA',
    timerTrack: 'rgba(255, 255, 255, 0.12)',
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
