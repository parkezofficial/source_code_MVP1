import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { QRCodeDisplay } from '@/components/QRCodeDisplay';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, Spacing, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  useGenerateCheckInCodeMutation,
  useHostDashboardQuery,
} from '@/modules/homeowner/hooks/useHomeowner';
import { useUiStore } from '@/store/ui.store';
import type { CheckInChallengeDTO } from '@/types/TypesApi';
import {
  formatOtpGroups,
  getCheckInRemainingSeconds,
} from '@/utils/checkInFormatters';
import { formatDuration, formatShortTime } from '@/utils/formatters';

interface HostBookingVerifyScreenProps {
  bookingId: string;
}

/**
 * Private Space Owner Booking Verification Screen (`C4`):
 * - Opened after accepting a request or tapping a confirmed stay on `HomeDashboardScreen`
 * - Does NOT generate any QR/OTP until the owner explicitly taps "Verify Booking" when the
 *   driver arrives, keeping the Redis TTL (5-minute) challenge strictly on-demand
 * - Displays the 6-digit OTP at the top, a high-contrast scannable QR code below,
 *   a server-clock-synced 5:00 countdown timer, and a Regenerate button upon expiry
 */
export function HostBookingVerifyScreen({ bookingId }: HostBookingVerifyScreenProps) {
  const theme = useTheme();
  const dashboardQuery = useHostDashboardQuery();
  const generateCode = useGenerateCheckInCodeMutation();
  const serverClockOffset = useUiStore((s) => s.serverClockOffset);

  const [challenge, setChallenge] = useState<CheckInChallengeDTO | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const booking = dashboardQuery.data?.activeBookings.find((b) => b.id === bookingId);

  // Tick wall-clock time every second while a challenge is active and resync on foreground resume
  useEffect(() => {
    if (!challenge) {
      return;
    }

    const tick = () => setNowMs(Date.now());
    const interval = setInterval(tick, 1000);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        tick();
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [challenge]);

  const handleGenerate = () => {
    generateCode.mutate(bookingId, {
      onSuccess: (created) => {
        setNowMs(Date.now());
        setChallenge(created);
      },
    });
  };

  const remainingSeconds = challenge
    ? getCheckInRemainingSeconds(challenge.expiresAt, nowMs + serverClockOffset)
    : 0;
  const isExpired = challenge !== null && remainingSeconds <= 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.homeowner.VERIFY_SCREEN_TITLE}
          subtitle={MESSAGES.homeowner.VERIFY_SCREEN_SUBTITLE}
          showBack
        />
      </View>

      {dashboardQuery.isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Booking Summary Strip */}
          <Card style={styles.bookingCard}>
            <View style={styles.bookingTop}>
              <View style={[styles.vehicleIcon, { backgroundColor: theme.buttonSecondary }]}>
                <CarFront size={20} color={theme.text} />
              </View>
              <View style={styles.bookingMeta}>
                <Text style={[styles.bookingTitle, { color: theme.text }]}>
                  {booking ? booking.vehicleId.toUpperCase() : bookingId}
                </Text>
                <Text style={[styles.bookingSub, { color: theme.textSecondary }]}>
                  {MESSAGES.bookings.BOOKING_ID_PREFIX}: {bookingId}
                  {booking ? ` · ${formatDuration(booking.durationMinutes)}` : ''}
                </Text>
              </View>
              <Pill
                label={
                  booking?.checkedIn
                    ? MESSAGES.bookings.STATUS_LIVE_SESSION
                    : MESSAGES.bookings.STATUS_CONFIRMED
                }
                tone={booking?.checkedIn ? 'good' : 'blue'}
              />
            </View>
          </Card>

          {booking?.checkedIn ? (
            /* Already Checked In State */
            <Card
              style={[
                styles.checkedInCard,
                { backgroundColor: theme.successBg, borderColor: theme.successBorder },
              ]}
            >
              <CheckCircle2 size={28} color={theme.success} />
              <Text style={[styles.checkedInTitle, { color: theme.successDark }]}>
                {MESSAGES.homeowner.VERIFY_CHECKED_IN_TITLE}
              </Text>
              <Text style={[styles.checkedInBody, { color: theme.text }]}>
                {MESSAGES.homeowner.VERIFY_CHECKED_IN_BODY}
              </Text>
            </Card>
          ) : !challenge ? (
            /* Pre-Generation Idle State: Code is ONLY generated when owner taps Verify Booking */
            <Card style={styles.idleCard}>
              <View style={[styles.shieldBadge, { backgroundColor: theme.buttonSecondary }]}>
                <ShieldCheck size={28} color={theme.text} />
              </View>
              <Text style={[styles.idleTitle, { color: theme.text }]}>
                {MESSAGES.homeowner.VERIFY_IDLE_TITLE}
              </Text>
              <Text style={[styles.idleBody, { color: theme.textSecondary }]}>
                {MESSAGES.homeowner.VERIFY_IDLE_BODY}
              </Text>
              <AppButton
                label={
                  generateCode.isPending
                    ? MESSAGES.homeowner.VERIFY_GENERATING_CTA
                    : MESSAGES.homeowner.VERIFY_BOOKING_CTA
                }
                disabled={generateCode.isPending}
                onPress={handleGenerate}
              />
            </Card>
          ) : (
            /* Active / Expired Challenge State: 6-Digit OTP at top + Scannable QR below */
            <View style={styles.challengeStack}>
              {/* 6-Digit OTP Hero at the Top */}
              <Card
                style={[
                  styles.otpCard,
                  {
                    backgroundColor: isExpired ? theme.dangerBg : theme.timerBg,
                    borderColor: isExpired ? theme.dangerBorder : theme.timerBorder,
                  },
                ]}
              >
                <View style={styles.otpHeader}>
                  <Text
                    style={[
                      styles.otpBadge,
                      { color: isExpired ? theme.dangerText : theme.timerMuted },
                    ]}
                  >
                    {MESSAGES.homeowner.VERIFY_OTP_BADGE}
                  </Text>
                  <Pill
                    label={
                      isExpired
                        ? MESSAGES.homeowner.REQUEST_EXPIRED_PILL
                        : MESSAGES.homeowner.VERIFY_EXPIRES_IN(
                            formatShortTime(remainingSeconds),
                          )
                    }
                    tone={isExpired ? 'danger' : remainingSeconds <= 60 ? 'warning' : 'good'}
                    icon={
                      <Clock
                        size={12}
                        color={isExpired ? theme.dangerText : theme.successDark}
                      />
                    }
                  />
                </View>

                <Text
                  selectable
                  style={[
                    styles.otpDigits,
                    TabularNums,
                    { color: isExpired ? theme.dangerText : theme.timerAccent },
                  ]}
                >
                  {formatOtpGroups(challenge.otp)}
                </Text>

                <Text
                  style={[
                    styles.redisNote,
                    { color: isExpired ? theme.dangerText : theme.timerMuted },
                  ]}
                >
                  {MESSAGES.homeowner.VERIFY_REDIS_NOTE}
                </Text>
              </Card>

              {isExpired ? (
                <Card
                  style={[
                    styles.expiredCard,
                    { backgroundColor: theme.warningBg, borderColor: theme.line },
                  ]}
                >
                  <View style={styles.expiredRow}>
                    <AlertTriangle size={18} color={theme.warningText} />
                    <Text style={[styles.expiredText, { color: theme.warningText }]}>
                      {MESSAGES.homeowner.VERIFY_EXPIRED_BANNER}
                    </Text>
                  </View>
                </Card>
              ) : (
                // Slightly compact QR (200px) so OTP card, QR, and Regenerate button fit comfortably.
                <QRCodeDisplay
                  value={challenge.qrToken}
                  size={200}
                  label={MESSAGES.homeowner.VERIFY_QR_LABEL}
                  caption={MESSAGES.homeowner.VERIFY_QR_CAPTION}
                />
              )}

              <AppButton
                label={
                  generateCode.isPending
                    ? MESSAGES.homeowner.VERIFY_GENERATING_CTA
                    : MESSAGES.homeowner.VERIFY_REGENERATE_CTA
                }
                tone={isExpired ? 'primary' : 'secondary'}
                icon={
                  <RefreshCw
                    size={16}
                    color={isExpired ? theme.onPrimary : theme.text}
                  />
                }
                disabled={generateCode.isPending}
                onPress={handleGenerate}
              />
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    // Keep the Regenerate QR & OTP button clear of the overlaid FloatingTabBar.
    paddingBottom: 140,
    gap: 16,
  },
  bookingCard: {
    gap: 8,
    // Prevent child pills or text from spilling past the card border on narrow screens.
    overflow: 'hidden',
  },
  bookingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    // Wrap the status pill onto the next line if booking ID + vehicle name need more width.
    flexWrap: 'wrap',
    gap: 12,
  },
  vehicleIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingMeta: {
    flex: 1,
    gap: 2,
  },
  bookingTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  bookingSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  checkedInCard: {
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  checkedInTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  checkedInBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  idleCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  shieldBadge: {
    width: 56,
    height: 56,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    textAlign: 'center',
  },
  idleBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 4,
  },
  challengeStack: {
    gap: 14,
  },
  otpCard: {
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
    paddingVertical: Spacing.four,
  },
  otpHeader: {
    width: '100%',
    flexDirection: 'row',
    // Wrap the expiry countdown pill inside the OTP box instead of overflowing horizontally.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBadge: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
    // Allow the OTP label to yield width to the countdown pill on compact devices.
    flexShrink: 1,
  },
  otpDigits: {
    fontFamily: Fonts.heading,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: 4,
  },
  redisNote: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
  },
  expiredCard: {
    borderWidth: 1,
  },
  expiredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  expiredText: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
  },
});
