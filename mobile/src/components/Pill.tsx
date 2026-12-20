import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type PillTone = 'soft' | 'primary' | 'good' | 'warning' | 'blue' | 'dark';

export interface PillProps {
  label: string;
  tone?: PillTone;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Pill({ label, tone = 'soft', icon, style }: PillProps) {
  const theme = useTheme();

  const toneStyles: Record<PillTone, { bg: string; fg: string }> = {
    soft: { bg: theme.buttonSecondary, fg: theme.text },
    primary: { bg: theme.primary, fg: '#040404' },
    good: { bg: '#DCFCE7', fg: '#166534' },
    warning: { bg: '#FEF3C7', fg: '#92400E' },
    blue: { bg: '#DBEAFE', fg: '#1E40AF' },
    dark: { bg: theme.buttonDark, fg: theme.background },
  };

  const palette = toneStyles[tone];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }, style]}>
      {icon}
      <Text style={[styles.text, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  text: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    lineHeight: 16,
  },
});
