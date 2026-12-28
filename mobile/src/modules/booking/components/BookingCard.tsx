import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Bike,
  CarFront,
  ChevronRight,
  Clock,
  MapPin,
} from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill, type PillTone } from '@/components/Pill';
import {
  BOOKING_STATUS,
  CONST_SETTLEMENT_CASH,
  PARKING_TYPES,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useBookingTimer } from '@/modules/booking/hooks/useBookingTimer';
import type { Booking, ParkingSpot, Vehicle } from '@/types/TypesDomain';
import {
  formatClock,
  formatDuration,
  formatMoney,
  formatShortTime,
} from '@/utils/formatters';
import { calculateCashTotal } from '@/utils/pricing';

export interface BookingCardProps {
  booking: Booking;
  spot: ParkingSpot;
  vehicle: Vehicle;
  onPress: () => void;
}

function getStatusBadge(
  booking: Booking,
  isOverstay: boolean,
): { label: string; tone: PillTone } {
  if (booking.status === BOOKING_STATUS.ACTIVE) {
    return isOverstay
      ? { label: MESSAGES.bookings.STATUS_OVERSTAY, tone: 'danger' }
      : { label: MESSAGES.bookings.STATUS_LIVE_SESSION, tone: 'primary' };
  }

  switch (booking.status) {
    case BOOKING_STATUS.CONFIRMED:
      return { label: MESSAGES.bookings.STATUS_CONFIRMED, tone: 'blue' };
    case BOOKING_STATUS.PENDING:
      return { label: MESSAGES.bookings.STATUS_PENDING, tone: 'warning' };
    case BOOKING_STATUS.COMPLETED:
      return { label: MESSAGES.bookings.STATUS_COMPLETED, tone: 'good' };
    case BOOKING_STATUS.DECLINED:
      return { label: MESSAGES.bookings.STATUS_DECLINED, tone: 'danger' };
    case BOOKING_STATUS.EXPIRED:
      return { label: MESSAGES.bookings.STATUS_EXPIRED, tone: 'soft' };
    case BOOKING_STATUS.NO_SHOW:
      return { label: MESSAGES.bookings.STATUS_NO_SHOW, tone: 'danger' };
    case BOOKING_STATUS.CANCELLED:
    default:
      return { label: MESSAGES.bookings.STATUS_CANCELLED, tone: 'danger' };
  }
}

export function BookingCard({ booking, spot, vehicle, onPress }: BookingCardProps) {
  const theme = useTheme();
  const timer = useBookingTimer(booking);

  const isLiveSession = booking.status === BOOKING_STATUS.ACTIVE;
  const isConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
  const isPending = booking.status === BOOKING_STATUS.PENDING;
  const isActiveGroup = isLiveSession || isConfirmed || isPending;
  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;

  const isOverstay = Boolean(timer?.isOverstay);
  const badge = getStatusBadge(booking, isOverstay);

  const hourlyRate =
    vehicle.type === VEHICLE_TYPES.BIKE ? spot.bikeHourlyRate : spot.carHourlyRate;
  const totalDurationMinutes = booking.durationMinutes + booking.extensionMinutes;
  const cash = calculateCashTotal(
    hourlyRate,
    totalDurationMinutes,
    timer?.overstayMinutes ?? 0,
  );

  const VehicleIcon = vehicle.type === VEHICLE_TYPES.BIKE ? Bike : CarFront;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${spot.name}, ${badge.label}`}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card
        style={[
          styles.card,
          isLiveSession && {
            borderColor: isOverstay ? theme.dangerBorder : theme.primary,
            borderWidth: 1.5,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.pillGroup}>
            <Pill label={badge.label} tone={badge.tone} />
            <Pill
              label={
                spot.type === PARKING_TYPES.HOME
                  ? MESSAGES.explore.HOME_DRIVEWAY_LABEL
                  : MESSAGES.explore.COMMERCIAL_LOT_LABEL
              }
              tone="soft"
            />
          </View>
          <ChevronRight size={18} color={theme.textSecondary} />
        </View>

        <View style={styles.titleSection}>
          <Text numberOfLines={1} style={[styles.spotName, { color: theme.text }]}>
            {spot.name}
          </Text>
          <View style={styles.metaRow}>
            <MapPin size={13} color={theme.textSecondary} />
            <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
              {spot.area} · {booking.createdAt}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <VehicleIcon size={13} color={theme.textSecondary} />
            <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
              {vehicle.name} · {vehicle.plate}
            </Text>
          </View>
        </View>

        {isActiveGroup && timer ? (
          <View
            style={[
              styles.timerStrip,
              {
                backgroundColor: isOverstay
                  ? theme.dangerBg
                  : isLiveSession
                    ? theme.timerBg
                    : theme.buttonSecondary,
                borderColor: isOverstay
                  ? theme.dangerBorder
                  : isLiveSession
                    ? theme.timerBorder
                    : theme.backgroundElement,
              },
            ]}
          >
            <View style={styles.timerHeader}>
              <View style={styles.timerLabelRow}>
                {isOverstay ? (
                  <AlertTriangle size={14} color={theme.danger} />
                ) : (
                  <Clock
                    size={14}
                    color={isLiveSession ? theme.timerAccent : theme.textSecondary}
                  />
                )}
                <Text
                  style={[
                    styles.timerLabel,
                    {
                      color: isOverstay
                        ? theme.dangerText
                        : isLiveSession
                          ? theme.timerMuted
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {isLiveSession
                    ? isOverstay
                      ? MESSAGES.bookings.TIMER_OVERSTAY
                      : MESSAGES.bookings.TIMER_TIME_LEFT
                    : isConfirmed
                      ? MESSAGES.bookings.TIMER_ARRIVAL_GRACE
                      : MESSAGES.bookings.TIMER_REQUEST_WINDOW}
                </Text>
              </View>

              <Text
                style={[
                  styles.timerDurationHint,
                  {
                    color: isOverstay
                      ? theme.dangerText
                      : isLiveSession
                        ? theme.timerMuted
                        : theme.textSecondary,
                  },
                ]}
              >
                {formatDuration(totalDurationMinutes)}
              </Text>
            </View>

            <View style={styles.timerValueRow}>
              <Text
                style={[
                  styles.timerValue,
                  TabularNums,
                  {
                    color: isOverstay
                      ? theme.danger
                      : isLiveSession
                        ? theme.timerAccent
                        : theme.text,
                  },
                ]}
              >
                {isLiveSession
                  ? formatClock(isOverstay ? timer.overstaySeconds : timer.remainingSeconds)
                  : formatShortTime(timer.remainingSeconds)}
              </Text>

              <View style={styles.priceBadge}>
                <Text
                  style={[
                    styles.priceAmount,
                    TabularNums,
                    { color: isLiveSession ? theme.timerText : theme.text },
                  ]}
                >
                  {formatMoney(cash.totalAmount)}
                </Text>
                <Text
                  style={[
                    styles.priceMethod,
                    { color: isLiveSession ? theme.timerMuted : theme.textSecondary },
                  ]}
                >
                  {CONST_SETTLEMENT_CASH}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.progressTrack,
                {
                  backgroundColor: isOverstay
                    ? theme.dangerBorder
                    : isLiveSession
                      ? theme.timerTrack
                      : theme.backgroundElement,
                },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round((isOverstay ? 1 : timer.remainingRatio) * 100)}%`,
                    backgroundColor: isOverstay
                      ? theme.danger
                      : timer.isPreExpiryWarning
                        ? theme.star
                        : isLiveSession
                          ? theme.timerProgress
                          : theme.primary,
                  },
                ]}
              />
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.closedFooter,
              { borderTopColor: theme.line },
            ]}
          >
            <Text style={[styles.closedMeta, { color: theme.textSecondary }]}>
              {isCompleted
                ? `${formatDuration(totalDurationMinutes)}${booking.completedAt ? ` · Ended ${booking.completedAt}` : ''}`
                : booking.cancellationReason ?? MESSAGES.bookings.DEFAULT_CANCELLATION_REASON}
            </Text>
            <Text
              style={[
                styles.closedAmount,
                TabularNums,
                { color: isCompleted ? theme.text : theme.textSecondary },
              ]}
            >
              {isCompleted
                ? MESSAGES.bookings.CASH_PAID_LABEL(formatMoney(cash.totalAmount))
                : MESSAGES.bookings.CASH_ZERO_CANCELLED}
            </Text>
          </View>
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.85,
  },
  card: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  titleSection: {
    gap: 4,
  },
  spotName: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    flex: 1,
  },
  timerStrip: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  timerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  timerDurationHint: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  timerValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  timerValue: {
    fontFamily: Fonts.heading,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  priceBadge: {
    alignItems: 'flex-end',
  },
  priceAmount: {
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  priceMethod: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  progressTrack: {
    height: 5,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  closedFooter: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 4,
  },
  closedMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  closedAmount: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
});
