import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, MapPin, ShieldAlert, Star } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { PARKING_TYPES, PRICING_DURATIONS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import type { ExploreSpotItem } from '@/modules/explore/hooks/useExplore';
import type { PricingDuration, Vehicle, VehicleType } from '@/types/TypesDomain';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { checkVehicleFit } from '@/utils/vehicleFit';

/** Props for the Explore interactive map preview and selected-spot preview card. */
export interface ExploreMapViewProps {
  /** Filtered Explore spots containing latitude/longitude coordinates. */
  spots: readonly ExploreSpotItem[];
  /** Driver's currently selected vehicle (used to compute Smart Vehicle Fit). */
  vehicle?: Vehicle;
  /** Active vehicle type filter (`car` or `bike`) used to pick the displayed rate. */
  vehicleType: VehicleType;
  /** Active pricing unit (`Hour`, `Day`, `Month`, `Year`) shown on map pins & preview. */
  durationFilter: PricingDuration;
  /** Called when the user taps "View spot details" on the selected pin's preview card. */
  onSelectSpot: (spotId: string) => void;
}

/** Short unit suffixes appended to formatted prices on map pins and preview cards. */
const DURATION_SUFFIX: Record<PricingDuration, string> = {
  [PRICING_DURATIONS.HOUR]: '/hr',
  [PRICING_DURATIONS.DAY]: '/day',
  [PRICING_DURATIONS.MONTH]: '/mo',
  [PRICING_DURATIONS.YEAR]: '/yr',
};

/**
 * Computes normalized percentage positions `(left%, top%)` from real `latitude`/`longitude`
 * coordinates so price pins sit cleanly inside the preview map canvas without clipping.
 */
function computePinPositions(spots: readonly ExploreSpotItem[]) {
  if (spots.length === 0) return new Map<string, { leftPct: number; topPct: number }>();

  const lats = spots.map((s) => s.latitude);
  const lngs = spots.map((s) => s.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = Math.max(0.01, maxLat - minLat);
  const lngSpan = Math.max(0.01, maxLng - minLng);

  const positions = new Map<string, { leftPct: number; topPct: number }>();
  spots.forEach((spot, index) => {
    const normX = spots.length === 1 ? 0.5 : (spot.longitude - minLng) / lngSpan;
    const normY = spots.length === 1 ? 0.5 : 1 - (spot.latitude - minLat) / latSpan;
    // Keep pins inside 14%..74% X and 18%..76% Y so pills never clip outside the canvas.
    const leftPct = Math.min(72, Math.max(10, 14 + normX * 56 + (index % 2) * 3));
    const topPct = Math.min(76, Math.max(18, 20 + normY * 52));
    positions.set(spot.id, { leftPct, topPct });
  });
  return positions;
}

/**
 * Interactive Explore Map preview with plotted price-pill pins and a selected-spot card.
 * Works immediately in Expo Go, iOS, Android, and Web without requiring a Google Maps API key;
 * designed to swap the canvas for `react-native-maps` `<MapView>` once native map keys are configured.
 */
export function ExploreMapView({
  spots,
  vehicle,
  vehicleType,
  durationFilter,
  onSelectSpot,
}: ExploreMapViewProps) {
  const theme = useTheme();
  const [selectedId, setSelectedId] = useState<string | undefined>(spots[0]?.id);

  const pinPositions = useMemo(() => computePinPositions(spots), [spots]);
  // Derived selection: automatically falls back to the first matching spot when filters change.
  const selectedSpot = useMemo(
    () => spots.find((s) => s.id === selectedId) ?? spots[0],
    [spots, selectedId],
  );
  const selectedFit = selectedSpot && vehicle ? checkVehicleFit(vehicle, selectedSpot) : null;
  const suffix = DURATION_SUFFIX[durationFilter];

  if (spots.length === 0) {
    return (
      <Card>
        <Text style={[styles.emptyTitle, { color: theme.text }]}>
          {MESSAGES.explore.EMPTY_TITLE}
        </Text>
        <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
          {MESSAGES.explore.EMPTY_SUBTITLE}
        </Text>
      </Card>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* Map Canvas */}
      <View
        style={[
          styles.canvas,
          { backgroundColor: theme.mapGround, borderColor: theme.line },
        ]}
      >
        {/* Subtle decorative road grid */}
        <View style={[styles.roadHorizontalTop, { backgroundColor: theme.mapRoad }]} />
        <View style={[styles.roadHorizontalBottom, { backgroundColor: theme.mapRoad }]} />
        <View style={[styles.roadVerticalLeft, { backgroundColor: theme.mapRoad }]} />
        <View style={[styles.roadVerticalRight, { backgroundColor: theme.mapRoad }]} />

        <View style={[styles.canvasBadge, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <MapPin size={13} color={theme.text} />
          <Text style={[styles.canvasBadgeText, { color: theme.text }]}>
            {MESSAGES.explore.MAP_INTERACTIVE_BADGE}
          </Text>
        </View>

        {spots.map((spot) => {
          const pos = pinPositions.get(spot.id) ?? { leftPct: 40, topPct: 45 };
          const rate = getSpotRate(spot, vehicleType, durationFilter);
          const isSelected = spot.id === selectedSpot?.id;

          return (
            <Pressable
              key={spot.id}
              accessibilityRole="button"
              accessibilityLabel={`${spot.name}, ${formatMoney(rate)}${suffix}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => setSelectedId(spot.id)}
              style={[
                styles.pinPill,
                {
                  left: `${pos.leftPct}%`,
                  top: `${pos.topPct}%`,
                  backgroundColor: isSelected ? theme.primary : theme.surface,
                  borderColor: isSelected ? theme.onPrimary : theme.line,
                  zIndex: isSelected ? 3 : 2,
                },
              ]}
            >
              <Text
                style={[
                  styles.pinText,
                  { color: isSelected ? theme.onPrimary : theme.text },
                ]}
              >
                {formatMoney(rate)}
                {suffix}
              </Text>
            </Pressable>
          );
        })}

        <Text style={[styles.canvasHint, { color: theme.textSecondary }]}>
          {MESSAGES.explore.MAP_TAP_PIN_HINT}
        </Text>
      </View>

      {/* Selected Spot Preview Card */}
      {selectedSpot ? (
        <Card style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <Pill
              label={
                selectedSpot.type === PARKING_TYPES.HOME
                  ? MESSAGES.explore.HOME_DRIVEWAY_LABEL
                  : MESSAGES.explore.COMMERCIAL_LOT_LABEL
              }
              tone="soft"
            />
            <View style={styles.ratingRow}>
              <Star size={13} color={theme.star} fill={theme.star} />
              <Text style={[styles.ratingText, { color: theme.text }]}>
                {selectedSpot.rating.toFixed(1)} ({selectedSpot.reviews})
              </Text>
            </View>
          </View>

          <Text numberOfLines={1} style={[styles.previewTitle, { color: theme.text }]}>
            {selectedSpot.name}
          </Text>
          <Text numberOfLines={1} style={[styles.previewMeta, { color: theme.textSecondary }]}>
            {selectedSpot.area} · {selectedSpot.distanceKm.toFixed(2)} km
          </Text>

          <View style={styles.previewFooter}>
            {selectedFit ? (
              <View style={styles.fitRow}>
                {selectedFit.fits ? (
                  <CheckCircle2 size={14} color={theme.success} />
                ) : (
                  <ShieldAlert size={14} color={theme.dangerText} />
                )}
                <Text
                  style={[
                    styles.fitText,
                    { color: selectedFit.fits ? theme.success : theme.dangerText },
                  ]}
                >
                  {selectedFit.fits
                    ? MESSAGES.explore.FIT_BADGE_CLEARED
                    : MESSAGES.explore.FIT_BADGE_TIGHT}
                </Text>
              </View>
            ) : (
              <View />
            )}

            <Text style={[styles.previewPrice, { color: theme.text }]}>
              {formatMoney(getSpotRate(selectedSpot, vehicleType, durationFilter))}
              <Text style={[styles.previewUnit, { color: theme.textSecondary }]}>{suffix}</Text>
            </Text>
          </View>

          <AppButton
            label={MESSAGES.explore.MAP_VIEW_DETAILS_CTA}
            tone="primary"
            onPress={() => onSelectSpot(selectedSpot.id)}
          />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  canvas: {
    height: 280,
    borderRadius: Radii.card,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  roadHorizontalTop: {
    position: 'absolute',
    top: '32%',
    left: 0,
    right: 0,
    height: 10,
    opacity: 0.75,
  },
  roadHorizontalBottom: {
    position: 'absolute',
    top: '68%',
    left: 0,
    right: 0,
    height: 8,
    opacity: 0.65,
  },
  roadVerticalLeft: {
    position: 'absolute',
    left: '28%',
    top: 0,
    bottom: 0,
    width: 10,
    opacity: 0.75,
  },
  roadVerticalRight: {
    position: 'absolute',
    left: '70%',
    top: 0,
    bottom: 0,
    width: 8,
    opacity: 0.65,
  },
  canvasBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    zIndex: 4,
  },
  canvasBadgeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },
  canvasHint: {
    position: 'absolute',
    bottom: 10,
    left: 14,
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    zIndex: 4,
  },
  pinPill: {
    position: 'absolute',
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  previewCard: {
    gap: 8,
  },
  previewHeader: {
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
    fontSize: 12,
  },
  previewTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  previewMeta: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 4,
  },
  fitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  fitText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  previewPrice: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  previewUnit: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  emptyTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  emptySub: {
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 4,
  },
});
