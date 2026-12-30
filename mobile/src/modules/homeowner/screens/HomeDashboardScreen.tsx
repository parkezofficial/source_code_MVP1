import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Bell, CalendarClock, IndianRupee, MapPin } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppSwitch } from '@/components/AppSwitch';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionTitle } from '@/components/SectionTitle';
import { SPOT_AVAILABILITY } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, Spacing, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { IncomingRequestCard } from '@/modules/homeowner/components/IncomingRequestCard';
import {
  useAcceptHostRequestMutation,
  useDeclineHostRequestMutation,
  useHostDashboardQuery,
  useToggleHostAvailabilityMutation,
} from '@/modules/homeowner/hooks/useHomeowner';
import { formatDuration, formatMoney } from '@/utils/formatters';

/**
 * Private Space Owner Dashboard (`C1`):
 * Provides the live Empty/Occupied driveway toggle, today's cash summary,
 * incoming booking request previews with 15-minute countdowns, and active stays.
 */
export function HomeDashboardScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dashboardQuery = useHostDashboardQuery();
  const toggleAvailability = useToggleHostAvailabilityMutation();
  const acceptRequest = useAcceptHostRequestMutation();
  const declineRequest = useDeclineHostRequestMutation();
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const dashboard = dashboardQuery.data;
  const isEmpty = dashboard?.space.availability === SPOT_AVAILABILITY.EMPTY;

  const handleToggleAvailability = (nextEmpty: boolean) => {
    const nextStatus = nextEmpty ? SPOT_AVAILABILITY.EMPTY : SPOT_AVAILABILITY.OCCUPIED;
    toggleAvailability.mutate(nextStatus);
  };

  const handleAccept = (bookingId: string) => {
    setBusyBookingId(bookingId);
    acceptRequest.mutate(bookingId, {
      onSuccess: () => {
        router.push(`/(homeowner)/booking-verify?bookingId=${encodeURIComponent(bookingId)}` as Href);
      },
      onSettled: () => setBusyBookingId(null),
    });
  };

  const handleDecline = (bookingId: string) => {
    Alert.alert(
      MESSAGES.homeowner.REQUEST_DECLINE_CONFIRM_TITLE,
      MESSAGES.homeowner.REQUEST_DECLINE_CONFIRM_BODY,
      [
        { text: MESSAGES.profile.SETTINGS_CANCEL, style: 'cancel' },
        {
          text: MESSAGES.homeowner.REQUEST_DECLINE_CONFIRM_CTA,
          style: 'destructive',
          onPress: () => {
            setBusyBookingId(bookingId);
            declineRequest.mutate(
              { bookingId },
              { onSettled: () => setBusyBookingId(null) },
            );
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={dashboardQuery.isRefetching}
            onRefresh={() => void dashboardQuery.refetch()}
            tintColor={theme.text}
          />
        }
      >
        <ScreenHeader
          title={MESSAGES.homeowner.DASHBOARD_TITLE}
          subtitle={MESSAGES.homeowner.DASHBOARD_SUBTITLE}
          right={
            dashboard ? (
              <Pill
                label={
                  isEmpty
                    ? MESSAGES.homeowner.STATUS_EMPTY_PILL
                    : MESSAGES.homeowner.STATUS_OCCUPIED_PILL
                }
                tone={isEmpty ? 'good' : 'warning'}
              />
            ) : null
          }
        />

        {dashboardQuery.isLoading ? (
          <Card style={styles.stateCard}>
            <ActivityIndicator color={theme.text} />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              {MESSAGES.homeowner.LOADING_DASHBOARD}
            </Text>
          </Card>
        ) : dashboardQuery.isError || !dashboard ? (
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {MESSAGES.network.GENERIC_ERROR}
            </Text>
            <AppButton
              label={MESSAGES.homeowner.RETRY_CTA}
              tone="primary"
              onPress={() => void dashboardQuery.refetch()}
            />
          </Card>
        ) : (
          <>
            {/* Empty / Occupied live availability toggle */}
            <Card style={styles.toggleCard}>
              <View style={styles.toggleHeader}>
                <View style={styles.toggleInfo}>
                  <Text style={[styles.toggleTitle, { color: theme.text }]}>
                    {MESSAGES.homeowner.TOGGLE_LABEL}
                  </Text>
                  <Text
                    style={[
                      styles.toggleStatus,
                      { color: isEmpty ? theme.success : theme.warningText },
                    ]}
                  >
                    {isEmpty
                      ? MESSAGES.homeowner.STATUS_EMPTY
                      : MESSAGES.homeowner.STATUS_OCCUPIED}
                  </Text>
                </View>
                <AppSwitch
                  value={isEmpty}
                  onValueChange={handleToggleAvailability}
                  disabled={toggleAvailability.isPending}
                  accessibilityLabel={MESSAGES.homeowner.TOGGLE_A11Y}
                />
              </View>
              <Text style={[styles.toggleHelper, { color: theme.textSecondary }]}>
                {isEmpty
                  ? MESSAGES.homeowner.TOGGLE_HELPER_EMPTY
                  : MESSAGES.homeowner.TOGGLE_HELPER_OCCUPIED}
              </Text>
            </Card>

            {/* Quick KPI strip */}
            <View style={styles.kpiRow}>
              <Card style={styles.kpiCard}>
                <IndianRupee size={16} color={theme.success} />
                <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                  {formatMoney(dashboard.todayEarnings)}
                </Text>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.homeowner.TODAY_CASH_LABEL}
                </Text>
              </Card>

              <Card style={styles.kpiCard}>
                <Bell size={16} color={theme.warningText} />
                <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                  {dashboard.pendingRequests.length}
                </Text>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.homeowner.PENDING_COUNT_LABEL}
                </Text>
              </Card>

              <Card style={styles.kpiCard}>
                <CalendarClock size={16} color={theme.cobalt} />
                <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                  {dashboard.activeBookings.length}
                </Text>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.homeowner.ACTIVE_COUNT_LABEL}
                </Text>
              </Card>
            </View>

            {/* Incoming requests preview */}
            <SectionTitle
              title={MESSAGES.homeowner.INCOMING_SECTION_TITLE}
              actionLabel={
                dashboard.pendingRequests.length > 0
                  ? MESSAGES.homeowner.INCOMING_VIEW_ALL
                  : undefined
              }
              onActionPress={() =>
                router.push('/(homeowner)/incoming-requests' as Href)
              }
            />

            {dashboard.pendingRequests.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {MESSAGES.homeowner.INCOMING_EMPTY_TITLE}
                </Text>
                <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                  {MESSAGES.homeowner.INCOMING_EMPTY_BODY}
                </Text>
              </Card>
            ) : (
              <View style={styles.stack}>
                {dashboard.pendingRequests.slice(0, 2).map((request) => (
                  <IncomingRequestCard
                    key={request.id}
                    booking={request}
                    hourlyRate={dashboard.space.carHourlyRate}
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                    accepting={
                      acceptRequest.isPending && busyBookingId === request.id
                    }
                    declining={
                      declineRequest.isPending && busyBookingId === request.id
                    }
                  />
                ))}
              </View>
            )}

            {/* Listed space summary */}
            <SectionTitle
              title={MESSAGES.homeowner.LISTING_SECTION_TITLE}
              actionLabel={MESSAGES.homeowner.LISTING_EDIT_ACTION}
              onActionPress={() => router.push('/(homeowner)/space' as Href)}
            />

            <Card style={styles.spaceCard}>
              <Text style={[styles.spaceName, { color: theme.text }]}>
                {dashboard.space.name}
              </Text>
              <View style={styles.addressRow}>
                <MapPin size={14} color={theme.textSecondary} />
                <Text
                  numberOfLines={1}
                  style={[styles.addressText, { color: theme.textSecondary }]}
                >
                  {dashboard.space.area}
                </Text>
              </View>
              <View style={styles.ratesRow}>
                <Pill
                  label={`Car ${formatMoney(dashboard.space.carHourlyRate)}/hr`}
                  tone="soft"
                />
                <Pill
                  label={`Bike ${formatMoney(dashboard.space.bikeHourlyRate)}/hr`}
                  tone="soft"
                />
                <Pill
                  label={`Max H ${dashboard.space.maxHeightM}m`}
                  tone="blue"
                />
              </View>
            </Card>

            {/* Active stays */}
            <SectionTitle title={MESSAGES.homeowner.ACTIVE_SECTION_TITLE} />

            {dashboard.activeBookings.length === 0 ? (
              <Card>
                <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                  {MESSAGES.homeowner.ACTIVE_EMPTY_BODY}
                </Text>
              </Card>
            ) : (
              <View style={styles.stack}>
                {dashboard.activeBookings.map((booking) => (
                  <Pressable
                    key={booking.id}
                    accessibilityRole="button"
                    accessibilityLabel={
                      booking.checkedIn
                        ? MESSAGES.homeowner.VERIFY_VIEW_SESSION_CTA
                        : MESSAGES.homeowner.VERIFY_OPEN_CARD_CTA
                    }
                    onPress={() =>
                      router.push(
                        `/(homeowner)/booking-verify?bookingId=${encodeURIComponent(booking.id)}` as Href,
                      )
                    }
                  >
                    <Card style={styles.activeRow}>
                      <View style={styles.activeInfo}>
                        <Text style={[styles.activeTitle, { color: theme.text }]}>
                          {booking.vehicleId.toUpperCase()}
                        </Text>
                        <Text style={[styles.activeMeta, { color: theme.textSecondary }]}>
                          {booking.createdAt} · {formatDuration(booking.durationMinutes)}
                        </Text>
                      </View>
                      <Pill
                        label={
                          booking.checkedIn
                            ? MESSAGES.homeowner.VERIFY_VIEW_SESSION_CTA
                            : MESSAGES.homeowner.VERIFY_OPEN_CARD_CTA
                        }
                        tone={booking.checkedIn ? 'good' : 'primary'}
                      />
                    </Card>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 120,
    gap: Spacing.three,
  },
  stateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.five,
    gap: Spacing.three,
  },
  stateTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    textAlign: 'center',
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  toggleCard: {
    gap: Spacing.two,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  toggleInfo: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
  },
  toggleStatus: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  toggleHelper: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  kpiCard: {
    flex: 1,
    padding: 12,
    gap: 6,
    borderRadius: Radii.md,
  },
  kpiValue: {
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  kpiLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  stack: {
    gap: Spacing.two,
  },
  emptyCard: {
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  spaceCard: {
    gap: Spacing.two,
  },
  spaceName: {
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    flex: 1,
  },
  ratesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: 4,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  activeInfo: {
    flex: 1,
    gap: 2,
  },
  activeTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
  },
  activeMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
});
