import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export interface SectionTitleProps {
  /** Primary heading text displayed on the left. */
  title: string;
  /** Optional supporting subtitle rendered directly below the heading. */
  subtitle?: string;
  /** Optional right-side action link label (only shown when `onActionPress` is also provided). */
  actionLabel?: string;
  /** Callback fired when the right-side action link is pressed. */
  onActionPress?: () => void;
  /** Optional container style override. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable section header for grouping cards, lists, and forms across all PullOver modules.
 * Keeps heading hierarchy, spacing, and optional right-side action links uniform.
 */
export function SectionTitle({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  style,
}: SectionTitleProps) {
  const theme = useTheme();
  const trimmedTitle = title.trim();
  const trimmedSubtitle = subtitle?.trim();
  const showAction = Boolean(actionLabel?.trim() && onActionPress);

  if (!trimmedTitle) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.textBlock}>
        <Text numberOfLines={2} style={[styles.title, { color: theme.text }]}>
          {trimmedTitle}
        </Text>
        {trimmedSubtitle ? (
          <Text numberOfLines={2} style={[styles.subtitle, { color: theme.textSecondary }]}>
            {trimmedSubtitle}
          </Text>
        ) : null}
      </View>

      {showAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onActionPress}
          hitSlop={8}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Text style={[styles.actionText, { color: theme.cobalt }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  textBlock: {
    flex: 1,
    gap: Spacing.half,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  actionBtn: {
    paddingVertical: Spacing.half,
  },
  actionText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.7,
  },
});
