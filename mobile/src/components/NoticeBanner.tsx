import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react-native';

import { NOTICE_TONES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useUiStore } from '@/store/ui.store';
import type { NoticeTone } from '@/types/TypesDomain';

export interface NoticeBannerProps {
  /** Auto-dismiss timeout in milliseconds. Pass `0` to keep the banner visible until dismissed. */
  autoHideMs?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Global non-blocking notification banner bound to `useUiStore`.
 * Renders info, success, warning, and error notices using semantic theme tokens
 * so any screen or middleware can surface feedback without duplicating alert UI.
 */
export function NoticeBanner({ autoHideMs = 4000, style }: NoticeBannerProps) {
  const theme = useTheme();
  const notice = useUiStore((state) => state.notice);
  const clearNotice = useUiStore((state) => state.clearNotice);

  const message = notice?.message.trim() ?? '';

  useEffect(() => {
    if (!notice || !message || autoHideMs <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      clearNotice();
    }, autoHideMs);

    return () => clearTimeout(timer);
  }, [notice, message, autoHideMs, clearNotice]);

  if (!notice || !message) {
    return null;
  }

  const toneConfig: Record<
    NoticeTone,
    { bg: string; fg: string; border: string; Icon: typeof Info }
  > = {
    [NOTICE_TONES.INFO]: {
      bg: theme.infoBg,
      fg: theme.infoText,
      border: theme.line,
      Icon: Info,
    },
    [NOTICE_TONES.SUCCESS]: {
      bg: theme.successBg,
      fg: theme.successDark,
      border: theme.successBorder,
      Icon: CheckCircle2,
    },
    [NOTICE_TONES.WARNING]: {
      bg: theme.warningBg,
      fg: theme.warningText,
      border: theme.line,
      Icon: AlertTriangle,
    },
    [NOTICE_TONES.ERROR]: {
      bg: theme.dangerBg,
      fg: theme.dangerDark,
      border: theme.dangerBorder,
      Icon: XCircle,
    },
  };

  const active = toneConfig[notice.tone] ?? toneConfig[NOTICE_TONES.INFO];
  const Icon = active.Icon;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: active.bg,
          borderColor: active.border,
        },
        style,
      ]}
    >
      <Icon size={18} color={active.fg} />
      <Text style={[styles.message, { color: active.fg }]}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={MESSAGES.uiKit.DISMISS_NOTICE}
        onPress={clearNotice}
        hitSlop={8}
        style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
      >
        <X size={16} color={active.fg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  message: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  closeBtn: {
    padding: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
