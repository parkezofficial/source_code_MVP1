import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';

import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export interface ScreenHeaderProps {
  /** Primary screen title displayed at the top left. */
  title: string;
  /** Optional muted subtitle rendered below `title`. */
  subtitle?: string;
  /** Renders a `44×44` back navigation button when true. */
  showBack?: boolean;
  /** Custom back handler overriding `router.back()`. */
  onBack?: () => void;
  /** Optional trailing accessory elements aligned on the right. */
  right?: ReactNode;
}

/** Shared top screen header with accessible back navigation, title/subtitle, and right actions. */
export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  right,
}: ScreenHeaderProps) {
  const router = useRouter();
  const theme = useTheme();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    // Guard against unhandled GO_BACK when a screen is opened as the root of a stack (e.g. via Redirect).
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/onboarding' as Href);
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftRow}>
        {showBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.uiKit.GO_BACK}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: theme.surface },
              pressed && styles.pressed,
            ]}
          >
            <ArrowLeft size={20} color={theme.text} />
          </Pressable>
        )}

        <View style={styles.titleBlock}>
          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[styles.subtitle, { color: theme.textSecondary }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pressed: {
    opacity: 0.75,
  },
});
