  import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export interface ProfileMenuRowProps {
  /** Leading icon element rendered on the left side of the row. */
  icon: ReactNode;
  /** Primary row label. */
  title: string;
  /** Optional muted helper line rendered beneath the title (e.g. "Get ₹50"). */
  subtitle?: string;
  /** Optional trailing accessory rendered to the left of the chevron. */
  rightBadge?: ReactNode;
  /** Whether to draw a subtle hairline divider underneath the row. */
  showDivider?: boolean;
  /** Navigation or action handler invoked on press. */
  onPress: () => void;
}

/**
 * Single tappable navigation row used in the Profile menu list.
 * Matches the clean icon-label-chevron layout while inheriting PullOver theme tokens.
 */
export function ProfileMenuRow({
  icon,
  title,
  subtitle,
  rightBadge,
  showDivider = true,
  onPress,
}: ProfileMenuRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.line,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.iconWrap}>{icon}</View>

      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>

      {rightBadge ? <View style={styles.rightBadge}>{rightBadge}</View> : null}
      <ChevronRight size={19} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  rightBadge: {
    marginRight: 4,
  },
});
