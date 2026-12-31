import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Car,
  CheckCircle2,
  ChevronRight,
  Heart,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  PARKING_TYPES,
  PRICING_DURATIONS,
  SPOT_IMAGE_KEYS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  useExploreVehiclesQuery,
  useSpotDetailQuery,
} from '@/modules/explore/hooks/useExplore';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { checkVehicleFit } from '@/utils/vehicleFit';

/** Bundled local hero photos keyed by `SpotImageKey`. */
const SPOT_IMAGES = {
  [SPOT_IMAGE_KEYS.HOME]: require('../../../../assets/images/spots/greenwood-driveway.png'),
  [SPOT_IMAGE_KEYS.COMMERCIAL]: require('../../../../assets/images/spots/metro-commercial-deck.png'),
} as const;

/**
 * Spot Details screen (`B3`).
 * Loads public spot details and driver vehicles via TanStack Query, runs Smart Vehicle Fit
 * checks (or offers a Quick-Add Vehicle CTA when none is saved), links to the Host/Lot
 * `PublicProfileScreen`, and enforces PullOver's privacy policy (no phone numbers exposed).
 */
export function SpotDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();

  const selectedVehicleId = useRoleStore((s) => s.selectedVehicleId);
  // Favourite spot IDs remain in `useAppStore` until Module 4F migrates Favourites to Query.
  const savedSpotIds = useAppStore((s) => s.savedSpotIds);
  const toggleSavedSpot = useAppStore((s) => s.toggleSavedSpot);

  const {
    data: spot,
    isLoading: isSpotLoading,
    isError: isSpotError,
    refetch: refetchSpot,
  } = useSpotDetailQuery(id);
  const { data: vehicles = [], isLoading: isVehiclesLoading } = useExploreVehiclesQuery();

  const vehicle = vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0];

  // Loading state while fetching spot details from `spotsService`.
  if (isSpotLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={MESSAGES.explore.DETAILS_TITLE} showBack />
          <Card style={styles.stateCard}>
            <ActivityIndicator size="small" color={theme.text} />
            <Text style={[styles.stateSub, { color: theme.textSecondary }]}>
              {MESSAGES.explore.LOADING_SPOTS}
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // Error / Not-Found state with a retry button.
  if (isSpotError || !spot) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={MESSAGES.explore.DETAILS_TITLE} showBack />
          <Card style={styles.stateCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {isSpotError
                ? MESSAGES.explore.ERROR_SPOTS_TITLE
                : MESSAGES.notFound.SPOT_NOT_FOUND}
            </Text>
            {isSpotError ? (
              <AppButton
                label={MESSAGES.explore.RETRY_CTA}
                tone="secondary"
                onPress={() => void refetchSpot()}
                style={styles.retryBtn}
              />
            ) : null}
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const isSaved = savedSpotIds.includes(spot.id);
  const fit = vehicle ? checkVehicleFit(vehicle, spot) : null;
  const activeVehicleType = vehicle?.type ?? VEHICLE_TYPES.CAR;
  const vehicleLabel =
    activeVehicleType === VEHICLE_TYPES.BIKE
      ? MESSAGES.vehicles.TYPE_BIKE_LABEL
      : MESSAGES.vehicles.TYPE_CAR_LABEL;

  // Client-side rate previews only; the backend owns the final cash settlement ledger.
  const hourly = getSpotRate(spot, activeVehicleType, PRICING_DURATIONS.HOUR);
  const daily = getSpotRate(spot, activeVehicleType, PRICING_DURATIONS.DAY);
  const monthly = getSpotRate(spot, activeVehicleType, PRICING_DURATIONS.MONTH);

  /** Opens the Host/Lot Public Profile screen (`B11`/`C6`/`D5`) without exposing phone numbers. */
  const handleOpenPublicProfile = () => {
    router.push(
      `/host/${spot.id}?spotId=${encodeURIComponent(spot.id)}&spotType=${encodeURIComponent(
        spot.type,
      )}` as Href,
    );
  };

  /** Launches Module 4B's Quick-Add Vehicle form and returns directly to this spot after saving. */
  const handleQuickAddVehicle = () => {
    const returnTo = encodeURIComponent(`/spot/${spot.id}`);
    router.push(`/vehicle/form?returnTo=${returnTo}` as Href);
  };

  /**
   * Previews the locked cash rate until Module 5A adds the `/booking/summary` (`B6`) route.
   * Keep this safe alert until `/booking/summary` exists so tapping Reserve never 404s.
   */
  const handleReserve = () => {
    Alert.alert(
      MESSAGES.explore.CASH_BOOKING_PREVIEW_TITLE,
      MESSAGES.explore.CASH_BOOKING_PREVIEW_BODY(formatMoney(hourly), spot.name),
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
            title={MESSAGES.explore.DETAILS_TITLE}
            showBack
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={MESSAGES.explore.SAVE_SPOT_A11Y}
                accessibilityState={{ selected: isSaved }}
                onPress={() => toggleSavedSpot(spot.id)}
                style={[styles.iconBtn, { backgroundColor: theme.surface }]}
              >
                <Heart
                  size={20}
                  color={isSaved ? theme.danger : theme.text}
                  fill={isSaved ? theme.danger : 'transparent'}
                />
              </Pressable>
            }
          />

          <Image
            source={SPOT_IMAGES[spot.imageKey]}
            style={styles.heroImage}
            contentFit="cover"
          />

          {/* Title, spot category pill, rating, and address */}
          <View style={styles.titleSection}>
            <View style={styles.pillRow}>
              <Pill
                label={
                  spot.type === PARKING_TYPES.HOME
                    ? MESSAGES.explore.HOME_DRIVEWAY_LABEL
                    : MESSAGES.explore.COMMERCIAL_LOT_LABEL
                }
                tone="primary"
              />
              <View style={styles.ratingRow}>
                <Star size={14} color={theme.star} fill={theme.star} />
                <Text style={[styles.ratingText, { color: theme.text }]}>
                  {spot.rating.toFixed(2)} ({spot.reviews} reviews)
                </Text>
              </View>
            </View>

            <Text style={[styles.spotTitle, { color: theme.text }]}>{spot.name}</Text>

            <View style={styles.addressRow}>
              <MapPin size={14} color={theme.textSecondary} />
              <Text style={[styles.addressText, { color: theme.textSecondary }]}>
                {spot.address} · {spot.distanceKm.toFixed(2)} km away
              </Text>
            </View>
          </View>

          {/* Smart Vehicle Fit banner OR Quick-Add Vehicle prompt when driver has no saved vehicle */}
          {fit ? (
            <Card
              style={[
                styles.fitCard,
                {
                  backgroundColor: fit.fits ? theme.successBg : theme.dangerBg,
                  borderColor: fit.fits ? theme.successBorder : theme.dangerBorder,
                },
              ]}
            >
              {fit.fits ? (
                <CheckCircle2 size={20} color={theme.success} />
              ) : (
                <ShieldAlert size={20} color={theme.dangerText} />
              )}
              <View style={styles.fitContent}>
                <Text
                  style={[
                    styles.fitTitle,
                    { color: fit.fits ? theme.successDark : theme.dangerDark },
                  ]}
                >
                  {fit.fits ? MESSAGES.explore.FIT_CLEARED : MESSAGES.explore.FIT_TOO_TIGHT}
                </Text>
                <Text
                  style={[
                    styles.fitReason,
                    { color: fit.fits ? theme.successMuted : theme.dangerText },
                  ]}
                >
                  {fit.reason} (Max {spot.maxLengthM}m × {spot.maxWidthM}m × {spot.maxHeightM}m)
                </Text>
              </View>
            </Card>
          ) : !isVehiclesLoading ? (
            <Card style={styles.quickAddCard}>
              <View style={styles.quickAddHeader}>
                <Car size={18} color={theme.text} />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {MESSAGES.explore.QUICK_ADD_VEHICLE_TITLE}
                </Text>
              </View>
              <Text style={[styles.quickAddBody, { color: theme.textSecondary }]}>
                {MESSAGES.explore.QUICK_ADD_VEHICLE_BODY}
              </Text>
              <AppButton
                label={MESSAGES.explore.QUICK_ADD_VEHICLE_CTA}
                tone="secondary"
                onPress={handleQuickAddVehicle}
              />
            </Card>
          ) : null}

          {/* Host / Commercial Lot card linking to PublicProfileScreen (no phone numbers exposed) */}
          <Card style={styles.hostCard}>
            <View style={styles.hostInfo}>
              <View style={styles.hostTitleRow}>
                {/* Shrink long commercial lot names (e.g. "Metro Deck Attendant") so the verified icon stays directly beside the name. */}
                <Text
                  numberOfLines={1}
                  style={[styles.hostName, { color: theme.text }]}
                >
                  {spot.host}
                </Text>
                {spot.verified ? (
                  <ShieldCheck size={16} color={theme.success} style={styles.verifiedIcon} />
                ) : null}
              </View>
              <Text style={[styles.hostSub, { color: theme.textSecondary }]}>
                {spot.type === PARKING_TYPES.HOME
                  ? MESSAGES.explore.VERIFIED_HOST_LABEL
                  : MESSAGES.explore.VERIFIED_LOT_LABEL}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={MESSAGES.explore.VIEW_PROFILE_CTA}
              onPress={handleOpenPublicProfile}
              style={[styles.profileBtn, { backgroundColor: theme.buttonSecondary }]}
            >
              <Text style={[styles.profileBtnText, { color: theme.text }]}>
                {MESSAGES.explore.VIEW_PROFILE_CTA}
              </Text>
              <ChevronRight size={16} color={theme.text} />
            </Pressable>
          </Card>

          {/* Cash Pricing Breakdown */}
          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.explore.CASH_PRICING_TITLE(vehicleLabel)}
            </Text>
            <View style={styles.pricingRow}>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.explore.RATE_HOURLY_LABEL}
                </Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>
                  {formatMoney(hourly)}
                </Text>
              </View>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.explore.RATE_DAILY_LABEL}
                </Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>
                  {formatMoney(daily)}
                </Text>
              </View>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>
                  {MESSAGES.explore.RATE_MONTHLY_LABEL}
                </Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>
                  {formatMoney(monthly)}
                </Text>
              </View>
            </View>
          </Card>

          {/* Amenities */}
          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.explore.AMENITIES_TITLE}
            </Text>
            <View style={styles.amenitiesWrap}>
              {spot.amenities.map((amenity) => (
                <Pill key={amenity} label={amenity} tone="soft" />
              ))}
            </View>
          </Card>

          {/* Spot Rules */}
          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.explore.RULES_TITLE}
            </Text>
            <View style={styles.rulesList}>
              {spot.rules.map((rule) => (
                <Text key={rule} style={[styles.ruleItem, { color: theme.textSecondary }]}>
                  • {rule}
                </Text>
              ))}
            </View>
          </Card>
        </ScrollView>

        {/* Sticky Bottom Cash Reservation Dock */}
        <View
          style={[
            styles.bottomDock,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.backgroundElement,
            },
          ]}
        >
          <View>
            <Text style={[styles.dockLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.LOCKED_CASH_RATE_LABEL}
            </Text>
            <Text style={[styles.dockPrice, { color: theme.text }]}>
              {formatMoney(hourly)}/hr
            </Text>
          </View>
          <AppButton
            label={MESSAGES.explore.RESERVE_CASH_CTA}
            tone="primary"
            disabled={fit ? !fit.fits : false}
            onPress={handleReserve}
            style={styles.dockBtn}
          />
        </View>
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
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 14,
  },
  stateCard: {
    alignItems: 'center',
    gap: 10,
  },
  stateSub: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  retryBtn: {
    alignSelf: 'stretch',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: 200,
    borderRadius: Radii.card,
  },
  titleSection: {
    gap: 6,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  spotTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    letterSpacing: -0.4,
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
  fitCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  fitContent: {
    flex: 1,
  },
  fitTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  fitReason: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  quickAddCard: {
    gap: 10,
  },
  quickAddHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickAddBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hostInfo: {
    flex: 1,
    // Allow flex child to shrink below intrinsic text width so the verified badge never gets pushed under the View profile button.
    minWidth: 0,
  },
  hostTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hostName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    flexShrink: 1,
  },
  verifiedIcon: {
    flexShrink: 0,
  },
  hostSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  profileBtn: {
    flexShrink: 0,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.sm,
  },
  profileBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  sectionCard: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  pricingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priceBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  priceLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  priceValue: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rulesList: {
    gap: 6,
  },
  ruleItem: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  bottomDock: {
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  dockLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  dockPrice: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  dockBtn: {
    flex: 1,
  },
});
