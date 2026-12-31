import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Tabs } from 'expo-router';
import {
  CalendarCheck,
  Car,
  Clock,
  Compass,
  Home,
  SlidersHorizontal,
  User,
} from 'lucide-react-native';

import { Colors, Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

type TabBarFn = Exclude<ComponentProps<typeof Tabs>['tabBar'], undefined>;
type FloatingTabBarProps = Parameters<TabBarFn>[0];

/** Inner padding of the floating dock bar used to align the sliding pill precisely. */
const BAR_PADDING = 6;

/** Spring physics tuned for a fluid, liquid-like glide without excessive oscillation. */
const LIQUID_SPRING = {
  damping: 18,
  stiffness: 220,
  mass: 0.82,
} as const;

/** Icon lookup map shared across Driver, Private Space Owner, and Commercial Lot workspaces. */
const TAB_ICONS: Record<string, typeof Compass> = {
  explore: Compass,
  bookings: CalendarCheck,
  vehicles: Car,
  profile: User,
  'home-dashboard': Home,
  space: SlidersHorizontal,
  'home-log': Clock,
  'home-profile': User,
  'lot-dashboard': Home,
  setup: SlidersHorizontal,
  'lot-log': Clock,
  'lot-profile': User,
};

interface AnimatedTabItemProps {
  icon: typeof Compass;
  label: string;
  isFocused: boolean;
  accessibilityLabel?: string;
  reducedMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

/**
 * Individual tab button inside `FloatingTabBar`.
 * Animates a subtle icon lift & scale when focused so the active tab feels responsive
 * alongside the gliding liquid pill underneath.
 */
function AnimatedTabItem({
  icon: Icon,
  label,
  isFocused,
  accessibilityLabel,
  reducedMotion,
  onPress,
  onLongPress,
}: AnimatedTabItemProps) {
  const theme = useTheme();
  const focusScale = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      focusScale.value = isFocused ? 1 : 0;
      return;
    }
    focusScale.value = withSpring(isFocused ? 1 : 0, {
      damping: 16,
      stiffness: 260,
    });
  }, [isFocused, reducedMotion, focusScale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: focusScale.value * -1.5 },
      { scale: 1 + focusScale.value * 0.08 },
    ],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabItem}
    >
      <Animated.View style={iconAnimatedStyle}>
        <Icon
          size={20}
          color={isFocused ? theme.onPrimary : theme.textSecondary}
          strokeWidth={isFocused ? 2.2 : 1.9}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          { color: isFocused ? theme.onPrimary : theme.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Shared floating bottom navigation bar used by all 3 PullOver role workspaces
 * (Driver, Private Space Owner, Commercial Lot).
 *
 * Features a 60fps Reanimated **Liquid Sliding Pill** indicator that glides smoothly
 * across tabs with subtle horizontal stretch & vertical squish during transit,
 * while respecting the OS Reduce Motion accessibility setting.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: FloatingTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = Boolean(useReducedMotion());

  const [barWidth, setBarWidth] = useState(0);
  const lastVisibleIndexRef = useRef(0);
  const hasInitializedRef = useRef(false);

  // Filter out hidden routes (e.g., `incoming-requests`, `booking-verify`, `analytics`)
  // so the liquid pill width and target index match the 4 visible bottom tabs.
  const visibleEntries = useMemo(
    () =>
      state.routes
        .map((route, originalIndex) => ({ route, originalIndex }))
        .filter(({ route }) => {
          const { options } = descriptors[route.key];
          const itemStyle = StyleSheet.flatten(options.tabBarItemStyle);
          return !(
            options.hidden ||
            (options as { href?: string | null }).href === null ||
            itemStyle?.display === 'none'
          );
        }),
    [state.routes, descriptors],
  );

  // Match the active route against visible tabs; returns `-1` for hidden sub-routes
  // (e.g., `analytics`, `booking-verify`), keeping the pill parked on its previous tab.
  const matchedVisibleIndex = visibleEntries.findIndex(
    (entry) => entry.originalIndex === state.index,
  );

  const visibleCount = Math.max(visibleEntries.length, 1);
  const innerWidth = Math.max(0, barWidth - BAR_PADDING * 2);
  const tabWidth = innerWidth / visibleCount;

  // Shared values driving the liquid pill horizontal glide and squash-and-stretch.
  const pillX = useSharedValue(0);
  const pillScaleX = useSharedValue(1);
  const pillScaleY = useSharedValue(1);

  useEffect(() => {
    if (tabWidth <= 0) return;

    const targetIndex =
      matchedVisibleIndex >= 0 ? matchedVisibleIndex : lastVisibleIndexRef.current;
    const targetX = targetIndex * tabWidth;
    const prevIndex = lastVisibleIndexRef.current;
    lastVisibleIndexRef.current = targetIndex;

    // Snap immediately on first layout or when Reduce Motion is enabled.
    if (!hasInitializedRef.current || reducedMotion) {
      hasInitializedRef.current = true;
      pillX.value = targetX;
      pillScaleX.value = 1;
      pillScaleY.value = 1;
      return;
    }

    // Glide the pill smoothly to the target tab using spring physics.
    pillX.value = withSpring(targetX, LIQUID_SPRING);

    // Add a subtle liquid stretch when travelling across tabs (stronger for multi-tab jumps).
    const distance = Math.abs(targetIndex - prevIndex);
    if (distance > 0) {
      const stretchX = Math.min(1.18, 1.09 + (distance - 1) * 0.04);
      const squishY = Math.max(0.9, 0.94 - (distance - 1) * 0.015);
      pillScaleX.value = withSequence(
        withTiming(stretchX, { duration: 110 }),
        withSpring(1, LIQUID_SPRING),
      );
      pillScaleY.value = withSequence(
        withTiming(squishY, { duration: 110 }),
        withSpring(1, LIQUID_SPRING),
      );
    }
  }, [matchedVisibleIndex, tabWidth, reducedMotion, pillX, pillScaleX, pillScaleY]);

  const liquidPillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pillX.value },
      { scaleX: pillScaleX.value },
      { scaleY: pillScaleY.value },
    ],
  }));

  const handleBarLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && Math.abs(nextWidth - barWidth) > 0.5) {
      setBarWidth(nextWidth);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View
        onLayout={handleBarLayout}
        style={[
          styles.bar,
          {
            backgroundColor: theme.surface,
            borderColor: theme.backgroundElement,
          },
        ]}
      >
        {/* Sliding Liquid Pill backdrop rendered behind tab items */}
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.liquidPill,
              {
                width: tabWidth,
                backgroundColor: theme.primary,
                shadowColor: theme.primary,
              },
              liquidPillStyle,
            ]}
          />
        ) : null}

        {visibleEntries.map(({ route, originalIndex }) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === originalIndex;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;

          const Icon = TAB_ICONS[route.name] ?? Compass;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <AnimatedTabItem
              key={route.key}
              icon={Icon}
              label={label}
              isFocused={isFocused}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              reducedMotion={reducedMotion}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 0,
    zIndex: 100,
  },
  bar: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: BAR_PADDING,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: Colors.light.shadow,
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  liquidPill: {
    position: 'absolute',
    top: BAR_PADDING,
    bottom: BAR_PADDING,
    left: BAR_PADDING,
    borderRadius: 22,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.28,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 22,
    gap: 4,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },
});
