import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { IncomingRequestCard } from '@/modules/homeowner/components/IncomingRequestCard';
import {
  useAcceptHostRequestMutation,
  useDeclineHostRequestMutation,
  useHostDashboardQuery,
} from '@/modules/homeowner/hooks/useHomeowner';
import type { Booking } from '@/types/TypesDomain';

/**
 * Private Space Owner Incoming Requests Queue (`C3`):
 * Lists all pending driveway booking requests with live 15-minute acceptance
 * countdowns and Accept/Decline actions.
 */
export function IncomingRequestsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dashboardQuery = useHostDashboardQuery();
  const acceptRequest = useAcceptHostRequestMutation();
  const declineRequest = useDeclineHostRequestMutation();
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const pendingRequests = dashboardQuery.data?.pendingRequests ?? [];
  const hourlyRate = dashboardQuery.data?.space.carHourlyRate ?? 40;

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

  const renderItem = ({ item }: { item: Booking }) => (
    <IncomingRequestCard
      booking={item}
      hourlyRate={hourlyRate}
      onAccept={handleAccept}
      onDecline={handleDecline}
      accepting={acceptRequest.isPending && busyBookingId === item.id}
      declining={declineRequest.isPending && busyBookingId === item.id}
    />
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.homeowner.REQUESTS_TITLE}
          subtitle={MESSAGES.homeowner.REQUESTS_SUBTITLE}
          showBack
        />
      </View>

      {dashboardQuery.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.text} />
        </View>
      ) : dashboardQuery.isError ? (
        <View style={styles.padded}>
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
        </View>
      ) : (
        <FlatList
          data={pendingRequests}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={dashboardQuery.isRefetching}
              onRefresh={() => void dashboardQuery.refetch()}
              tintColor={theme.text}
            />
          }
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {MESSAGES.homeowner.INCOMING_EMPTY_TITLE}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                {MESSAGES.homeowner.INCOMING_EMPTY_BODY}
              </Text>
            </Card>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: Spacing.three,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  stateTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: 120,
    gap: Spacing.three,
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
});
