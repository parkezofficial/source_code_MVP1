import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export type PillTone = 'soft' | 'primary' | 'good' | 'warning' | 'blue' | 'dark' | 'danger';

export interface PillProps {
  label: string;
  tone?: PillTone;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Compact status/category badge pill mapped to semantic theme tokens. */
export function Pill({ label, tone = 'soft', icon, style }: PillProps) {
  const theme = useTheme();

  const toneStyles: Record<PillTone, { bg: string; fg: string }> = {
    soft: { bg: theme.buttonSecondary, fg: theme.text },
    primary: { bg: theme.primary, fg: theme.onPrimary },
    good: { bg: theme.successPillBg, fg: theme.successDark },
    warning: { bg: theme.warningBg, fg: theme.warningText },
    blue: { bg: theme.infoBg, fg: theme.infoText },
    dark: { bg: theme.buttonDark, fg: theme.background },
    danger: { bg: theme.dangerBg, fg: theme.dangerText },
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
    // Clamp pill width to its parent container so long labels never overflow cards.
    maxWidth: '100%',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  text: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    lineHeight: 16,
    // Allow pill text to shrink/wrap cleanly inside narrow flex rows.
    flexShrink: 1,
  },
});
