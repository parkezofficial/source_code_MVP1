import { useMemo, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarCheck, CheckCircle2, XCircle } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { BOOKING_TABS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { BottomTabInset, Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { BookingCard } from '@/modules/booking/components/BookingCard';
import { getBookingTabForStatus } from '@/modules/booking/hooks/useBookingTimer';
import { useAppStore } from '@/store/app.store';
import type { Booking, BookingTab } from '@/types/TypesDomain';

const TAB_ORDER: readonly BookingTab[] = [
  BOOKING_TABS.ACTIVE,
  BOOKING_TABS.COMPLETED,
  BOOKING_TABS.CANCELLED,
];

function getTabLabel(tab: BookingTab): string {
  switch (tab) {
    case BOOKING_TABS.ACTIVE:
      return MESSAGES.bookings.TAB_ACTIVE;
    case BOOKING_TABS.COMPLETED:
      return MESSAGES.bookings.TAB_COMPLETED;
    case BOOKING_TABS.CANCELLED:
      return MESSAGES.bookings.TAB_CANCELLED;
  }
}

function getEmptyStateCopy(tab: BookingTab): { title: string; body: string } {
  switch (tab) {
    case BOOKING_TABS.ACTIVE:
      return {
        title: MESSAGES.bookings.EMPTY_ACTIVE_TITLE,
        body: MESSAGES.bookings.EMPTY_ACTIVE_BODY,
      };
    case BOOKING_TABS.COMPLETED:
      return {
        title: MESSAGES.bookings.EMPTY_COMPLETED_TITLE,
        body: MESSAGES.bookings.EMPTY_COMPLETED_BODY,
      };
    case BOOKING_TABS.CANCELLED:
      return {
        title: MESSAGES.bookings.EMPTY_CANCELLED_TITLE,
        body: MESSAGES.bookings.EMPTY_CANCELLED_BODY,
      };
  }
}

export function BookingsScreen() {
  const router = useRouter();
  const theme = useTheme();

  const bookings = useAppStore((s) => s.bookings);
  const spots = useAppStore((s) => s.spots);
  const vehicles = useAppStore((s) => s.vehicles);

  const [selectedTab, setSelectedTab] = useState<BookingTab>(BOOKING_TABS.ACTIVE);

  const groupedBookings = useMemo<Record<BookingTab, Booking[]>>(() => {
    const groups: Record<BookingTab, Booking[]> = {
      [BOOKING_TABS.ACTIVE]: [],
      [BOOKING_TABS.COMPLETED]: [],
      [BOOKING_TABS.CANCELLED]: [],
    };

    for (const booking of bookings) {
      const bucket = getBookingTabForStatus(booking.status);
      groups[bucket].push(booking);
    }

    return groups;
  }, [bookings]);

  const activeCount = groupedBookings[BOOKING_TABS.ACTIVE].length;
  const visibleBookings = groupedBookings[selectedTab];
  const emptyCopy = getEmptyStateCopy(selectedTab);

  const EmptyIcon =
    selectedTab === BOOKING_TABS.ACTIVE
      ? CalendarCheck
      : selectedTab === BOOKING_TABS.COMPLETED
        ? CheckCircle2
        : XCircle;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <FlatList
        data={visibleBookings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: BottomTabInset + 36 },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        ListHeaderComponent={
          <>
            <ScreenHeader
              title={MESSAGES.bookings.MY_BOOKINGS_TITLE}
              subtitle={MESSAGES.bookings.ACTIVE_OR_UPCOMING(activeCount)}
            />

            <View
              style={[
                styles.tabBar,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.backgroundElement,
                },
              ]}
            >
              {TAB_ORDER.map((tab) => {
                const isSelected = selectedTab === tab;
                const count = groupedBookings[tab].length;
                return (
                  <Pressable
                    key={tab}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedTab(tab)}
                    style={[
                      styles.tabButton,
                      isSelected && { backgroundColor: theme.primary },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={[
                        styles.tabLabel,
                        { color: isSelected ? theme.onPrimary : theme.textSecondary },
                      ]}
                    >
                      {getTabLabel(tab)}
                    </Text>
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
                          {
                            color: isSelected ? theme.primary : theme.textSecondary,
                          },
                        ]}
                      >
                        {count}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        }
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: theme.buttonSecondary },
              ]}
            >
              <EmptyIcon size={26} color={theme.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {emptyCopy.title}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              {emptyCopy.body}
            </Text>
            {selectedTab === BOOKING_TABS.ACTIVE ? (
              <AppButton
                label={MESSAGES.bookings.EXPLORE_SPOTS_CTA}
                tone="primary"
                onPress={() => router.push('/(driver)/explore' as Href)}
                style={styles.exploreBtn}
              />
            ) : null}
          </Card>
        }
        renderItem={({ item: booking }) => {
          const spot = spots.find((item) => item.id === booking.spotId);
          const vehicle = vehicles.find((item) => item.id === booking.vehicleId);
          if (!spot || !vehicle) return null;

          return (
            <BookingCard
              booking={booking}
              spot={spot}
              vehicle={vehicle}
              onPress={() => router.push(`/booking/${booking.id}` as Href)}
            />
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginTop: 10,
    marginBottom: 16,
    gap: 2,
  },
  tabButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radii.sm,
    gap: 4,
  },
  tabLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    textAlign: 'center',
    flexShrink: 1,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
  },
  separator: {
    height: 12,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  exploreBtn: {
    marginTop: 10,
    alignSelf: 'stretch',
  },
});
