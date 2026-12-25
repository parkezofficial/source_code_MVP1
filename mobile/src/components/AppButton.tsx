import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export type AppButtonTone = 'primary' | 'dark' | 'secondary' | 'outline' | 'danger';

export interface AppButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  tone?: AppButtonTone;
  icon?: ReactNode;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Semantic action button primitive supporting loading, disabled, and icon states. */
export function AppButton({
  label,
  tone = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  ...rest
}: AppButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || loading;

  const containerColors: Record<AppButtonTone, ViewStyle> = {
    primary: { backgroundColor: theme.primary },
    dark: { backgroundColor: theme.buttonDark },
    secondary: { backgroundColor: theme.buttonSecondary },
    outline: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.textSecondary,
    },
    danger: { backgroundColor: theme.dangerButton },
  };

  const textColors: Record<AppButtonTone, string> = {
    primary: theme.onPrimary,
    dark: theme.background,
    secondary: theme.text,
    outline: theme.text,
    danger: theme.onDark,
  };

  return (
    <Pressable
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        containerColors[tone],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColors[tone]} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, { color: textColors[tone] }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
});
