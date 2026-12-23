import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export interface AppSwitchProps {
  /** Current boolean toggle state. */
  value: boolean;
  /** Callback invoked with the next boolean value on press. */
  onValueChange: (nextValue: boolean) => void;
  /** Optional accessible label describing what the switch controls. */
  accessibilityLabel?: string;
  /** Disables interaction and dims the switch when true. */
  disabled?: boolean;
}

const TRACK_WIDTH = 50;
const TRACK_HEIGHT = 28;
const THUMB_SIZE = 22;
const THUMB_OFFSET_OFF = 2;
const THUMB_OFFSET_ON = TRACK_WIDTH - THUMB_SIZE - 4;

/**
 * Custom cross-platform toggle switch that avoids Android's translucent native
 * Switch track rendering, ensuring crisp contrast in both Light and Dark themes.
 */
export function AppSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: AppSwitchProps) {
  const theme = useTheme();
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [progress, value]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [THUMB_OFFSET_OFF, THUMB_OFFSET_ON],
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      style={[
        styles.track,
        {
          backgroundColor: value ? theme.primary : theme.switchTrackOff,
          borderColor: value ? theme.primary : theme.switchTrackBorderOff,
        },
        disabled && styles.disabled,
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            backgroundColor: value ? theme.switchThumbOn : theme.switchThumbOff,
            shadowColor: theme.shadow,
            transform: [{ translateX }],
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: Radii.pill,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2,
    elevation: 2,
  },
  disabled: {
    opacity: 0.45,
  },
});
