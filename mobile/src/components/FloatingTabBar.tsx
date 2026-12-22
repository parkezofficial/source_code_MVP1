import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: FloatingTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.surface,
            borderColor: theme.backgroundElement,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const itemStyle = StyleSheet.flatten(options.tabBarItemStyle);
          if (
            options.hidden ||
            (options as { href?: string | null }).href === null ||
            itemStyle?.display === 'none'
          ) {
            return null;
          }

          const isFocused = state.index === index;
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
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[
                styles.tabItem,
                isFocused && { backgroundColor: theme.primary },
              ]}
            >
              <Icon
                size={20}
                color={isFocused ? theme.onPrimary : theme.textSecondary}
                strokeWidth={isFocused ? 2.2 : 1.9}
              />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: 28,
    borderWidth: 1,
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
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 22,
    gap: 4,
  },
  tabLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },
});
