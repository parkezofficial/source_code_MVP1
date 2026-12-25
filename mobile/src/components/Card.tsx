import { StyleSheet, View, type ViewProps } from 'react-native';

import { Radii, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export interface CardProps extends ViewProps {
  /** Whether to apply standard inner card padding (`16px`). Defaults to `true`. */
  padded?: boolean;
}

/** Elevated themed card container using PullOver's standard `20px` corner radius (`Radii.card`). */
export function Card({ style, padded = true, ...rest }: CardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.backgroundElement,
        },
        padded && styles.padded,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    borderWidth: 1,
  },
  padded: {
    padding: Spacing.three,
  },
});
