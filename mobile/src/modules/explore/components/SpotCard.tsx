import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Heart, MapPin, ShieldAlert, Star } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import {
  PARKING_TYPES,
  PRICING_DURATIONS,
  SPOT_IMAGE_KEYS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import type { ParkingSpot, PricingDuration, Vehicle, VehicleType } from '@/types/TypesDomain';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { checkVehicleFit } from '@/utils/vehicleFit';

/** Local bundled fallback thumbnails keyed by `SpotImageKey`. */
const SPOT_IMAGES = {
  [SPOT_IMAGE_KEYS.HOME]: require('../../../../assets/images/spots/greenwood-driveway.png'),
  [SPOT_IMAGE_KEYS.COMMERCIAL]: require('../../../../assets/images/spots/metro-commercial-deck.png'),
} as const;

/** Short unit labels paired with the active Explore `durationFilter`. */
const DURATION_SUFFIX: Record<PricingDuration, string> = {
  [PRICING_DURATIONS.HOUR]: '/hr',
  [PRICING_DURATIONS.DAY]: '/day',
  [PRICING_DURATIONS.MONTH]: '/mo',
  [PRICING_DURATIONS.YEAR]: '/yr',
};

export interface SpotCardProps {
  /** Public parking spot record rendered by this card. */
  spot: ParkingSpot;
  /** Driver's active vehicle (optional; enables the Smart Vehicle Fit badge when present). */
  vehicle?: Vehicle;
  /** Active Explore vehicle filter (`car` or `bike`) used for pricing when no vehicle is saved. */
  vehicleType?: VehicleType;
  /** Selected pricing duration (`Hour`, `Day`, `Month`, `Year`) from `useExploreFilterStore`. */
  durationFilter?: PricingDuration;
  /** Whether the driver has favourited this spot. */
  isSaved: boolean;
  /** Toggles favourite status for this spot. */
  onToggleSave: () => void;
  /** Navigates to `SpotDetailsScreen` when the card is tapped. */
  onPress: () => void;
}

/**
 * Compact Explore list card displaying spot photo, rating, area/distance,
 * Smart Vehicle Fit status, and locked cash rate.
 * Intentionally omits phone numbers and Call buttons per PullOver's privacy policy.
 */
export function SpotCard({
  spot,
  vehicle,
  vehicleType,
  durationFilter = PRICING_DURATIONS.HOUR,
  isSaved,
  onToggleSave,
  onPress,
}: SpotCardProps) {
  const theme = useTheme();
  const resolvedVehicleType = vehicleType ?? vehicle?.type ?? VEHICLE_TYPES.CAR;
  const displayRate = getSpotRate(spot, resolvedVehicleType, durationFilter);
  const fit = vehicle ? checkVehicleFit(vehicle, spot) : null;
  const isCovered = spot.amenities.some((a) => a.toLowerCase().includes('covered'));
  const rateSuffix = DURATION_SUFFIX[durationFilter];

  return (
    // Keep the outer container a non-interactive Card so the card body Pressable and
    // favourite Heart Pressable are siblings (avoids nested <button> DOM errors on Web).
    <Card padded={false} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.thumbWrap}>
          <Image
            source={SPOT_IMAGES[spot.imageKey]}
            style={styles.thumb}
            contentFit="cover"
          />
        </View>

        <View style={styles.body}>
          {/* Top row: spot type/covered badge and rating (leaves room on right for sibling heart button) */}
          <View style={styles.topRow}>
            <View style={styles.badgesRow}>
              <Pill
                label={
                  isCovered
                    ? MESSAGES.explore.COVERED_BADGE
                    : spot.type === PARKING_TYPES.HOME
                      ? MESSAGES.explore.DRIVEWAY_BADGE
                      : MESSAGES.explore.LOT_BADGE
                }
                tone="soft"
              />
              <View style={styles.ratingRow}>
                <Star size={13} color={theme.star} fill={theme.star} />
                <Text style={[styles.ratingText, { color: theme.text }]}>
                  {spot.rating.toFixed(1)}
                </Text>
                <Text style={[styles.reviewCount, { color: theme.textSecondary }]}>
                  ({spot.reviews})
                </Text>
              </View>
            </View>
          </View>

          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {spot.name}
          </Text>

          <View style={styles.metaRow}>
            <MapPin size={12} color={theme.textSecondary} />
            <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
              {spot.area} · {spot.distanceKm.toFixed(2)} km
            </Text>
          </View>

          {/* Bottom row: Smart Vehicle Fit indicator + locked cash price */}
          <View style={styles.bottomRow}>
            {fit ? (
              <View style={styles.fitBadge}>
                {fit.fits ? (
                  <CheckCircle2 size={13} color={theme.success} />
                ) : (
                  <ShieldAlert size={13} color={theme.dangerText} />
                )}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.fitText,
                    { color: fit.fits ? theme.success : theme.dangerText },
                  ]}
                >
                  {fit.fits
                    ? MESSAGES.explore.FIT_BADGE_CLEARED
                    : MESSAGES.explore.FIT_BADGE_TIGHT}
                </Text>
              </View>
            ) : (
              <View />
            )}

            <Text style={[styles.price, { color: theme.text }]}>
              {formatMoney(displayRate)}
              <Text style={[styles.priceUnit, { color: theme.textSecondary }]}>
                {rateSuffix}
              </Text>
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Sibling favourite button positioned over top-right so it never nests inside the card button. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isSaved
            ? MESSAGES.explore.SAVE_SPOT_REMOVE_A11Y
            : MESSAGES.explore.SAVE_SPOT_ADD_A11Y
        }
        accessibilityState={{ selected: isSaved }}
        onPress={onToggleSave}
        hitSlop={10}
        style={({ pressed }) => [styles.heartBtn, pressed && styles.pressed]}
      >
        <Heart
          size={18}
          color={isSaved ? theme.danger : theme.textSecondary}
          fill={isSaved ? theme.danger : 'transparent'}
        />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    position: 'relative',
  },
  row: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  thumbWrap: {
    width: 96,
    height: 104,
    borderRadius: 14,
    overflow: 'hidden',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    // Reserve space on the right for the sibling heart button overlay.
    paddingRight: 32,
  },
  heartBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
  reviewCount: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  title: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    flex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  fitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  fitText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  price: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  priceUnit: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.85,
  },
});
