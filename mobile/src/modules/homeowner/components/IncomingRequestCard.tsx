import { StyleSheet, Text, View } from 'react-native';
import { Clock, ShieldCheck } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { Fonts, Spacing, TabularNums } from '@/constants/ConstantsTheme';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { useTheme } from '@/hooks/use-theme';
import { useRequestCountdown } from '@/modules/homeowner/hooks/useRequestCountdown';
import type { Booking } from '@/types/TypesDomain';
import { formatDuration, formatMoney, formatShortTime } from '@/utils/formatters';

export interface IncomingRequestCardProps {
  /** Pending homeowner booking request to display. */
  booking: Booking;
  /** Hourly cash rate used to display the locked agreed cash estimate preview. */
  hourlyRate: number;
  /** Called when the host taps Accept. */
  onAccept: (bookingId: string) => void;
  /** Called when the host taps Decline. */
  onDecline: (bookingId: string) => void;
  /** True while this booking's accept mutation is in flight. */
  accepting?: boolean;
  /** True while this booking's decline mutation is in flight. */
  declining?: boolean;
}

/**
 * Displays a single incoming driveway booking request with a live 15-minute
 * countdown timer, locked cash estimate preview, and Accept/Decline actions.
 */
export function IncomingRequestCard({
  booking,
  hourlyRate,
  onAccept,
  onDecline,
  accepting = false,
  declining = false,
}: IncomingRequestCardProps) {
  const theme = useTheme();
  const { secondsLeft, isExpired, isUrgent } = useRequestCountdown(booking);
  const estimatedCash = Math.ceil(booking.durationMinutes / 60) * hourlyRate;
  const isBusy = accepting || declining;

  const timerTone = isExpired || isUrgent ? 'danger' : 'warning';
  const timerLabel = isExpired
    ? MESSAGES.homeowner.REQUEST_EXPIRED_PILL
    : `${MESSAGES.homeowner.REQUEST_TIMER_LABEL} ${formatShortTime(secondsLeft)}`;

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.idBlock}>
          <View style={styles.verifiedRow}>
            <ShieldCheck size={15} color={theme.success} />
            <Text style={[styles.bookingCode, { color: theme.text }]}>
              {booking.vehicleId.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.metaText, { color: theme.textSecondary }]}>
            {booking.createdAt}
          </Text>
        </View>

        <Pill
          label={timerLabel}
          tone={timerTone}
          icon={
            <Clock
              size={13}
              color={timerTone === 'danger' ? theme.dangerText : theme.warningText}
            />
          }
        />
      </View>

      <View style={[styles.metricsRow, { borderColor: theme.line }]}>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            {MESSAGES.homeowner.REQUEST_DURATION_LABEL}
          </Text>
          <Text style={[styles.metricValue, { color: theme.text }]}>
            {formatDuration(booking.durationMinutes)}
          </Text>
        </View>

        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            {MESSAGES.homeowner.REQUEST_ESTIMATE_LABEL}
          </Text>
          <Text style={[styles.metricValue, TabularNums, { color: theme.text }]}>
            {formatMoney(estimatedCash)}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <AppButton
          label={MESSAGES.homeowner.REQUEST_DECLINE_CTA}
          tone="secondary"
          disabled={isBusy || isExpired}
          loading={declining}
          onPress={() => onDecline(booking.id)}
          style={styles.actionBtn}
        />
        <AppButton
          label={MESSAGES.homeowner.REQUEST_ACCEPT_CTA}
          tone="primary"
          disabled={isBusy || isExpired}
          loading={accepting}
          onPress={() => onAccept(booking.id)}
          style={styles.actionBtn}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  idBlock: {
    flex: 1,
    gap: 2,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bookingCode: {
    fontFamily: Fonts.heading,
    fontSize: 15,
  },
  metaText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 10,
    gap: Spacing.three,
  },
  metric: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  metricValue: {
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
  },
});
