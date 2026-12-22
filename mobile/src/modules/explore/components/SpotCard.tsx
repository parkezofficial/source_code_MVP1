import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Heart, MapPin, ShieldAlert, Star } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { PARKING_TYPES, PRICING_DURATIONS, SPOT_IMAGE_KEYS, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import type { ParkingSpot, Vehicle } from '@/types/TypesDomain';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { checkVehicleFit } from '@/utils/vehicleFit';

const SPOT_IMAGES = {
  [SPOT_IMAGE_KEYS.HOME]: require('../../../../assets/images/spots/greenwood-driveway.png'),
  [SPOT_IMAGE_KEYS.COMMERCIAL]: require('../../../../assets/images/spots/metro-commercial-deck.png'),
} as const;

export interface SpotCardProps {
  spot: ParkingSpot;
  vehicle?: Vehicle;
  isSaved: boolean;
  onToggleSave: () => void;
  onPress: () => void;
}

export function SpotCard({
  spot,
  vehicle,
  isSaved,
  onToggleSave,
  onPress,
}: SpotCardProps) {
  const theme = useTheme();
  const vehicleType = vehicle?.type ?? VEHICLE_TYPES.CAR;
  const hourlyRate = getSpotRate(spot, vehicleType, PRICING_DURATIONS.HOUR);
  const fit = vehicle ? checkVehicleFit(vehicle, spot) : null;
  const isCovered = spot.amenities.some((a) => a.toLowerCase().includes('covered'));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card padded={false} style={styles.card}>
        <View style={styles.row}>
          <Image
            source={SPOT_IMAGES[spot.imageKey]}
            style={styles.thumb}
            contentFit="cover"
          />

          <View style={styles.body}>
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

              <Pressable
                accessibilityLabel={isSaved ? 'Remove from saved' : 'Save spot'}
                onPress={onToggleSave}
                hitSlop={8}
              >
                <Heart
                  size={18}
                  color={isSaved ? theme.danger : theme.textSecondary}
                  fill={isSaved ? theme.danger : 'transparent'}
                />
              </Pressable>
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
                    {fit.fits ? 'Fits vehicle' : 'Too tight'}
                  </Text>
                </View>
              ) : (
                <View />
              )}

              <Text style={[styles.price, { color: theme.text }]}>
                {formatMoney(hourlyRate)}
                <Text style={[styles.priceUnit, { color: theme.textSecondary }]}>/hr</Text>
              </Text>
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 96,
    height: 104,
    borderRadius: 14,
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
  },
  priceUnit: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.85,
  },
});
