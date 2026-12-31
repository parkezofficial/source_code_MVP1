import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

/** Single segment item rendered inside `LiquidSegmentedControl`. */
export interface LiquidSegmentOption<T extends string> {
  key: T;
  label: string;
  /** Optional numeric counter pill displayed beside the label (e.g. Active/Completed counts). */
  badge?: number;
  /** Optional icon renderer receiving the active/inactive foreground color. */
  icon?: (color: string) => ReactNode;
}

export interface LiquidSegmentedControlProps<T extends string> {
  options: readonly LiquidSegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  /** Track background variant: `'surface'` (bordered card track) or `'secondary'` (tinted inset track). */
  trackTone?: 'surface' | 'secondary';
  /** Compact height variant for inline toggles (e.g. List/Map switch on Explore). */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TRACK_PADDING = 4;

/** Tuned spring physics matching `FloatingTabBar` for consistent app-wide fluidity. */
const LIQUID_SPRING = {
  damping: 18,
  stiffness: 230,
  mass: 0.8,
} as const;

/**
 * Reusable 60fps Reanimated **Liquid Sliding Pill** segmented control.
 * Used across Bookings (`Active/Completed/Cancelled`), Explore (`List/Map`),
 * Host Analytics (`All Months/Monthly`), Parking Log (`All/Car/Bike`),
 * Ratings (`Taken/Given`), and Settings (`System/Light/Dark`).
 *
 * Glides smoothly with subtle horizontal stretch & vertical squish during transitions
 * and automatically respects the OS Reduce Motion accessibility setting.
 */
export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  trackTone = 'secondary',
  compact = false,
  style,
}: LiquidSegmentedControlProps<T>) {
  const theme = useTheme();
  const reducedMotion = Boolean(useReducedMotion());

  const [trackWidth, setTrackWidth] = useState(0);
  const lastIndexRef = useRef(0);
  const hasInitializedRef = useRef(false);

  const selectedIndex = Math.max(
    0,
    options.findIndex((item) => item.key === value),
  );
  const segmentCount = Math.max(options.length, 1);
  const innerWidth = Math.max(0, trackWidth - TRACK_PADDING * 2);
  const segmentWidth = innerWidth / segmentCount;

  const pillX = useSharedValue(0);
  const pillScaleX = useSharedValue(1);
  const pillScaleY = useSharedValue(1);

  useEffect(() => {
    if (segmentWidth <= 0) return;

    const targetX = selectedIndex * segmentWidth;
    const prevIndex = lastIndexRef.current;
    lastIndexRef.current = selectedIndex;

    if (!hasInitializedRef.current || reducedMotion) {
      hasInitializedRef.current = true;
      pillX.value = targetX;
      pillScaleX.value = 1;
      pillScaleY.value = 1;
      return;
    }

    pillX.value = withSpring(targetX, LIQUID_SPRING);

    const distance = Math.abs(selectedIndex - prevIndex);
    if (distance > 0) {
      const stretchX = Math.min(1.16, 1.08 + (distance - 1) * 0.04);
      const squishY = Math.max(0.91, 0.94 - (distance - 1) * 0.015);
      pillScaleX.value = withSequence(
        withTiming(stretchX, { duration: 105 }),
        withSpring(1, LIQUID_SPRING),
      );
      pillScaleY.value = withSequence(
        withTiming(squishY, { duration: 105 }),
        withSpring(1, LIQUID_SPRING),
      );
    }
  }, [selectedIndex, segmentWidth, reducedMotion, pillX, pillScaleX, pillScaleY]);

  const liquidPillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pillX.value },
      { scaleX: pillScaleX.value },
      { scaleY: pillScaleY.value },
    ],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && Math.abs(nextWidth - trackWidth) > 0.5) {
      setTrackWidth(nextWidth);
    }
  };

  const trackColors =
    trackTone === 'surface'
      ? {
          backgroundColor: theme.surface,
          borderColor: theme.backgroundElement,
          borderWidth: 1,
        }
      : {
          backgroundColor: theme.buttonSecondary,
          borderColor: 'transparent',
          borderWidth: 0,
        };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        compact && styles.trackCompact,
        trackColors,
        style,
      ]}
    >
      {/* Gliding Liquid Pill indicator behind the segment buttons */}
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.liquidPill,
            compact && styles.liquidPillCompact,
            {
              width: segmentWidth,
              backgroundColor: theme.primary,
              shadowColor: theme.primary,
            },
            liquidPillStyle,
          ]}
        />
      ) : null}

      {options.map((option) => {
        const isSelected = option.key === value;
        const fg = isSelected ? theme.onPrimary : theme.textSecondary;

        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(option.key)}
            style={[styles.segmentBtn, compact && styles.segmentBtnCompact]}
          >
            {option.icon ? option.icon(fg) : null}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[
                styles.segmentLabel,
                compact && styles.segmentLabelCompact,
                { color: fg },
              ]}
            >
              {option.label}
            </Text>
            {typeof option.badge === 'number' ? (
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: isSelected
                      ? theme.darkCard
                      : theme.buttonSecondary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    TabularNums,
                    { color: isSelected ? theme.primary : theme.textSecondary },
                  ]}
                >
                  {option.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    padding: TRACK_PADDING,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  trackCompact: {
    borderRadius: Radii.sm,
  },
  liquidPill: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: Radii.sm,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.24,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  liquidPillCompact: {
    borderRadius: 9,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 8,
    zIndex: 1,
  },
  segmentBtnCompact: {
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  segmentLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    flexShrink: 1,
  },
  segmentLabelCompact: {
    fontSize: 12,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
  },
});
