import { useState } from 'react';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Banknote,
  Bike,
  CarFront,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  ShieldCheck,
  XCircle,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill, type PillTone } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  BOOKING_STATUS,
  BOOKING_TIMER_DEFAULTS,
  CONST_SETTLEMENT_CASH,
  PARKING_TYPES,
  ROLES,
  SPOT_IMAGE_KEYS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { DriverCheckInCard } from '@/modules/booking/components/DriverCheckInCard';
import { useBookingTimer } from '@/modules/booking/hooks/useBookingTimer';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';
import {
  formatClock,
  formatDuration,
  formatMoney,
  formatShortTime,
  telHref,
} from '@/utils/formatters';
import { calculateCashTotal } from '@/utils/pricing';

const SPOT_IMAGES = {
  [SPOT_IMAGE_KEYS.HOME]: require('../../../../assets/images/spots/greenwood-driveway.png'),
  [SPOT_IMAGE_KEYS.COMMERCIAL]: require('../../../../assets/images/spots/metro-commercial-deck.png'),
} as const;

export function BookingDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const [scannerOpen, setScannerOpen] = useState(false);

  const role = useRoleStore((s) => s.activeRole);
  const bookings = useAppStore((s) => s.bookings);
  const spots = useAppStore((s) => s.spots);
  const vehicles = useAppStore((s) => s.vehicles);
  const checkInBooking = useAppStore((s) => s.checkInBooking);
  const extendBooking = useAppStore((s) => s.extendBooking);
  const completeBooking = useAppStore((s) => s.completeBooking);
  const cancelBooking = useAppStore((s) => s.cancelBooking);

  const booking = bookings.find((item) => item.id === id);
  const spot = booking ? spots.find((item) => item.id === booking.spotId) : undefined;
  const vehicle = booking
    ? vehicles.find((item) => item.id === booking.vehicleId)
    : undefined;

  const timer = useBookingTimer(booking);

  if (!booking || !spot || !vehicle || !timer) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.notFoundWrap}>
          <ScreenHeader title={MESSAGES.bookings.DETAILS_TITLE} showBack />
          <Card>
            <Text style={[styles.notFoundText, { color: theme.text }]}>
              {MESSAGES.notFound.BOOKING_NOT_FOUND}
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const isLiveSession = booking.status === BOOKING_STATUS.ACTIVE;
  const isConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
  const isPending = booking.status === BOOKING_STATUS.PENDING;
  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
  const isCancelledGroup = !isLiveSession && !isConfirmed && !isPending && !isCompleted;
  const isOverstay = timer.isOverstay;

  const totalDurationMinutes = booking.durationMinutes + booking.extensionMinutes;
  const hourlyRate =
    vehicle.type === VEHICLE_TYPES.BIKE ? spot.bikeHourlyRate : spot.carHourlyRate;
  const cash = calculateCashTotal(
    hourlyRate,
    totalDurationMinutes,
    timer.overstayMinutes,
  );

  const canChat =
    spot.type === PARKING_TYPES.HOME && role !== ROLES.COMMERCIAL;
  const VehicleIcon = vehicle.type === VEHICLE_TYPES.BIKE ? Bike : CarFront;

  const statusPill: { label: string; tone: PillTone } = isLiveSession
    ? isOverstay
      ? { label: MESSAGES.bookings.STATUS_OVERSTAY, tone: 'danger' }
      : { label: MESSAGES.bookings.STATUS_LIVE_SESSION, tone: 'primary' }
    : isConfirmed
      ? { label: MESSAGES.bookings.STATUS_CONFIRMED, tone: 'blue' }
      : isPending
        ? { label: MESSAGES.bookings.STATUS_PENDING, tone: 'warning' }
        : isCompleted
          ? { label: MESSAGES.bookings.STATUS_COMPLETED, tone: 'good' }
          : { label: MESSAGES.bookings.STATUS_CANCELLED, tone: 'danger' };

  const handleCall = () => {
    Linking.openURL(telHref(spot.phone));
  };

  const handleChat = () => {
    Alert.alert(
      MESSAGES.bookings.CHAT_COMING_SOON_TITLE,
      MESSAGES.bookings.CHAT_COMING_SOON_BODY,
    );
  };

  const handleExtend = () => {
    extendBooking(booking.id, BOOKING_TIMER_DEFAULTS.EXTENSION_STEP_MINUTES);
  };

  const handleEndSession = () => {
    Alert.alert(
      MESSAGES.bookings.END_SESSION_CONFIRM_TITLE,
      MESSAGES.bookings.END_SESSION_CONFIRM_BODY(formatMoney(cash.totalAmount)),
      [
        { text: MESSAGES.bookings.KEEP_BOOKING, style: 'cancel' },
        {
          text: MESSAGES.bookings.CONFIRM_ACTION,
          onPress: () => completeBooking(booking.id, timer.elapsedSeconds),
        },
      ],
    );
  };

  const handleCancel = () => {
    Alert.alert(
      MESSAGES.bookings.CANCEL_CONFIRM_TITLE,
      MESSAGES.bookings.CANCEL_CONFIRM_BODY,
      [
        { text: MESSAGES.bookings.KEEP_BOOKING, style: 'cancel' },
        {
          text: MESSAGES.bookings.CONFIRM_ACTION,
          style: 'destructive',
          onPress: () => cancelBooking(booking.id),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.page}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title={MESSAGES.bookings.DETAILS_TITLE}
            subtitle={`${MESSAGES.bookings.BOOKING_ID_PREFIX} · ${booking.id.toUpperCase()}`}
            showBack
          />

          <View style={styles.pillRow}>
            <Pill label={statusPill.label} tone={statusPill.tone} />
            <Pill
              label={
                spot.type === PARKING_TYPES.HOME
                  ? MESSAGES.explore.HOME_DRIVEWAY_LABEL
                  : MESSAGES.explore.COMMERCIAL_LOT_LABEL
              }
              tone="soft"
            />
          </View>

          {isLiveSession || isConfirmed || isPending ? (
            <View
              style={[
                styles.heroTimerCard,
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
              <View style={styles.heroHeader}>
                <View style={styles.heroLabelRow}>
                  {isOverstay ? (
                    <AlertTriangle size={15} color={theme.danger} />
                  ) : (
                    <Clock
                      size={15}
                      color={isLiveSession ? theme.timerAccent : theme.textSecondary}
                    />
                  )}
                  <Text
                    style={[
                      styles.heroLabel,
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
                    styles.heroBadgeText,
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

              <Text
                style={[
                  styles.heroClock,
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

              {isLiveSession ? (
                <View
                  style={[
                    styles.heroStatsRow,
                    { borderTopColor: isOverstay ? theme.dangerBorder : theme.timerBorder },
                  ]}
                >
                  <View style={styles.heroStatItem}>
                    <Text style={[styles.heroStatLabel, { color: theme.timerMuted }]}>
                      {MESSAGES.bookings.TIMER_ELAPSED}
                    </Text>
                    <Text
                      style={[styles.heroStatValue, TabularNums, { color: theme.timerText }]}
                    >
                      {formatClock(timer.elapsedSeconds)}
                    </Text>
                  </View>
                  <View style={styles.heroStatItemRight}>
                    <Text style={[styles.heroStatLabel, { color: theme.timerMuted }]}>
                      {MESSAGES.bookings.TIMER_SCHEDULED}
                    </Text>
                    <Text
                      style={[styles.heroStatValue, TabularNums, { color: theme.timerText }]}
                    >
                      {formatDuration(totalDurationMinutes)}
                    </Text>
                  </View>
                </View>
              ) : null}

              {timer.isPreExpiryWarning ? (
                <View
                  style={[
                    styles.warningBanner,
                    { backgroundColor: theme.warningBg },
                  ]}
                >
                  <AlertTriangle size={15} color={theme.warningText} />
                  <Text style={[styles.warningText, { color: theme.warningText }]}>
                    {MESSAGES.bookings.PRE_EXPIRY_WARNING}
                  </Text>
                </View>
              ) : null}

              {booking.extensionMinutes > 0 ? (
                <Text style={[styles.extensionNote, { color: theme.primary }]}>
                  {MESSAGES.bookings.EXTENSION_APPLIED(booking.extensionMinutes)}
                </Text>
              ) : null}
            </View>
          ) : (
            <Card
              style={[
                styles.closedBanner,
                {
                  backgroundColor: isCompleted ? theme.successBg : theme.dangerBg,
                  borderColor: isCompleted ? theme.successBorder : theme.dangerBorder,
                },
              ]}
            >
              {isCompleted ? (
                <CheckCircle2 size={22} color={theme.success} />
              ) : (
                <XCircle size={22} color={theme.dangerText} />
              )}
              <View style={styles.closedBannerBody}>
                <Text
                  style={[
                    styles.closedBannerTitle,
                    { color: isCompleted ? theme.successDark : theme.dangerDark },
                  ]}
                >
                  {isCompleted
                    ? MESSAGES.bookings.CASH_PAID_LABEL(formatMoney(cash.totalAmount))
                    : MESSAGES.bookings.CASH_ZERO_CANCELLED}
                </Text>
                <Text
                  style={[
                    styles.closedBannerSub,
                    { color: isCompleted ? theme.successMuted : theme.dangerText },
                  ]}
                >
                  {isCompleted
                    ? `${formatDuration(totalDurationMinutes)} · ${booking.createdAt}${booking.completedAt ? ` → ${booking.completedAt}` : ''}`
                    : booking.cancellationReason ?? MESSAGES.bookings.DEFAULT_CANCELLATION_REASON}
                </Text>
              </View>
            </Card>
          )}

          {isConfirmed ? (
            <DriverCheckInCard
              bookingId={booking.id}
              scannerOpen={scannerOpen}
              onScannerOpenChange={setScannerOpen}
              onVerified={() => checkInBooking(booking.id)}
            />
          ) : null}

          <Card style={styles.spotCard}>
            <Image
              source={SPOT_IMAGES[spot.imageKey]}
              style={styles.spotImage}
              contentFit="cover"
            />
            <View style={styles.spotBody}>
              <Text style={[styles.spotName, { color: theme.text }]}>
                {spot.name}
              </Text>
              <View style={styles.metaRow}>
                <MapPin size={14} color={theme.textSecondary} />
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {spot.address} · {spot.distanceKm.toFixed(2)} km
                </Text>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.line }]} />

              <View style={styles.vehicleRow}>
                <View
                  style={[
                    styles.vehicleIconWrap,
                    { backgroundColor: theme.buttonSecondary },
                  ]}
                >
                  <VehicleIcon size={18} color={theme.text} />
                </View>
                <View style={styles.vehicleInfo}>
                  <Text style={[styles.vehicleName, { color: theme.text }]}>
                    {vehicle.name}
                  </Text>
                  <Text style={[styles.vehicleSub, { color: theme.textSecondary }]}>
                    {vehicle.plate} · {vehicle.category} · {vehicle.color}
                  </Text>
                </View>
              </View>
            </View>
          </Card>

          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Banknote size={18} color={theme.text} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {MESSAGES.bookings.CASH_ESTIMATE_TITLE}
              </Text>
            </View>

            <View style={styles.ledgerRow}>
              <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                {MESSAGES.bookings.CASH_BASE_RATE} ({formatDuration(totalDurationMinutes)})
              </Text>
              <Text style={[styles.ledgerValue, TabularNums, { color: theme.text }]}>
                {isCancelledGroup ? formatMoney(0) : formatMoney(cash.baseAmount)}
              </Text>
            </View>

            <View style={styles.ledgerRow}>
              <Text style={[styles.ledgerLabel, { color: theme.textSecondary }]}>
                {MESSAGES.bookings.CASH_OVERSTAY_FEE}
              </Text>
              <Text
                style={[
                  styles.ledgerValue,
                  TabularNums,
                  { color: isOverstay ? theme.dangerText : theme.successMuted },
                ]}
              >
                {isOverstay
                  ? formatMoney(cash.overstayAmount)
                  : MESSAGES.bookings.CASH_GRACE_ZERO}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.line }]} />

            <View style={styles.ledgerRow}>
              <Text style={[styles.ledgerTotalLabel, { color: theme.text }]}>
                {MESSAGES.bookings.CASH_TOTAL_LABEL}
              </Text>
              <Text style={[styles.ledgerTotalValue, TabularNums, { color: theme.text }]}>
                {isCancelledGroup ? formatMoney(0) : formatMoney(cash.totalAmount)}
              </Text>
            </View>

            <Text style={[styles.cashNote, { color: theme.textSecondary }]}>
              {CONST_SETTLEMENT_CASH} · {MESSAGES.booking.CASH_ONLY_NOTICE}
            </Text>
          </Card>

          <Card style={styles.hostCard}>
            <View style={styles.hostTopRow}>
              <View style={styles.hostInfo}>
                <View style={styles.hostNameRow}>
                  <Text style={[styles.hostName, { color: theme.text }]}>
                    {spot.host}
                  </Text>
                  {spot.verified ? (
                    <ShieldCheck size={16} color={theme.success} />
                  ) : null}
                </View>
                <Text style={[styles.hostPhone, { color: theme.textSecondary }]}>
                  {spot.phone}
                </Text>
              </View>
            </View>

            <View style={styles.contactRow}>
              <Pressable
                onPress={handleCall}
                style={({ pressed }) => [
                  styles.contactBtn,
                  { backgroundColor: theme.buttonSecondary },
                  pressed && styles.pressed,
                ]}
              >
                <Phone size={15} color={theme.text} />
                <Text style={[styles.contactBtnText, { color: theme.text }]}>
                  {spot.type === PARKING_TYPES.HOME
                    ? MESSAGES.bookings.ACTION_CALL_OWNER
                    : MESSAGES.bookings.ACTION_CALL_LOT}
                </Text>
              </Pressable>

              {canChat ? (
                <Pressable
                  onPress={handleChat}
                  style={({ pressed }) => [
                    styles.contactBtn,
                    { backgroundColor: theme.buttonSecondary },
                    pressed && styles.pressed,
                  ]}
                >
                  <MessageCircle size={15} color={theme.text} />
                  <Text style={[styles.contactBtnText, { color: theme.text }]}>
                    {MESSAGES.bookings.ACTION_CHAT_HOST}
                  </Text>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.commercialNoteBox,
                    { backgroundColor: theme.buttonSecondary },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.commercialNoteText, { color: theme.textSecondary }]}
                  >
                    {MESSAGES.bookings.COMMERCIAL_NO_CHAT_NOTE}
                  </Text>
                </View>
              )}
            </View>
          </Card>
        </ScrollView>

        {isLiveSession || isConfirmed || isPending ? (
          <View
            style={[
              styles.bottomDock,
              {
                backgroundColor: theme.surface,
                borderTopColor: theme.backgroundElement,
              },
            ]}
          >
            {isLiveSession ? (
              <View style={styles.dockActionsRow}>
                <AppButton
                  label={MESSAGES.bookings.ACTION_EXTEND(
                    BOOKING_TIMER_DEFAULTS.EXTENSION_STEP_MINUTES,
                  )}
                  tone="secondary"
                  icon={<Plus size={16} color={theme.text} />}
                  onPress={handleExtend}
                  style={styles.dockSecondaryBtn}
                />
                <AppButton
                  label={MESSAGES.bookings.ACTION_END_SESSION}
                  tone="primary"
                  onPress={handleEndSession}
                  style={styles.dockPrimaryBtn}
                />
              </View>
            ) : isConfirmed ? (
              <View style={styles.dockActionsRow}>
                <AppButton
                  label={MESSAGES.bookings.ACTION_CANCEL_BOOKING}
                  tone="secondary"
                  onPress={handleCancel}
                  style={styles.dockSecondaryBtn}
                />
                <AppButton
                  label={MESSAGES.bookings.VERIFY_SCAN_QR_CTA}
                  tone="primary"
                  onPress={() => setScannerOpen(true)}
                  style={styles.dockPrimaryBtn}
                />
              </View>
            ) : (
              <AppButton
                label={MESSAGES.bookings.ACTION_CANCEL_BOOKING}
                tone="danger"
                onPress={handleCancel}
              />
            )}
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  notFoundWrap: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 12,
  },
  notFoundText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 14,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroTimerCard: {
    borderRadius: Radii.card,
    borderWidth: 1.5,
    padding: 18,
    gap: 12,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  heroBadgeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  heroClock: {
    fontFamily: Fonts.heading,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1,
  },
  progressTrack: {
    height: 7,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  heroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  heroStatItem: {
    gap: 2,
  },
  heroStatItemRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  heroStatLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  heroStatValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  warningText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    flex: 1,
  },
  extensionNote: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  closedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  closedBannerBody: {
    flex: 1,
    gap: 2,
  },
  closedBannerTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  closedBannerSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  spotCard: {
    padding: 0,
    overflow: 'hidden',
  },
  spotImage: {
    width: '100%',
    height: 150,
  },
  spotBody: {
    padding: 16,
    gap: 8,
  },
  spotName: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    flex: 1,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vehicleIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  vehicleSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  sectionCard: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  ledgerLabel: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  ledgerValue: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  ledgerTotalLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  ledgerTotalValue: {
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  cashNote: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  hostCard: {
    gap: 12,
  },
  hostTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hostInfo: {
    flex: 1,
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hostName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  hostPhone: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 10,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.sm,
  },
  contactBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  commercialNoteBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
  },
  commercialNoteText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  pressed: {
    opacity: 0.78,
  },
  bottomDock: {
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  dockActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dockSecondaryBtn: {
    flex: 0.9,
  },
  dockPrimaryBtn: {
    flex: 1.3,
  },
});
