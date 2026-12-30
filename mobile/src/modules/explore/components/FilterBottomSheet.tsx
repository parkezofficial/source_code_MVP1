import { forwardRef, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { X } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppSwitch } from '@/components/AppSwitch';
import { AMENITY_CHOICES } from '@/constants/ConstantsAppConfig';
import {
  FILTER_DEFAULTS,
  PARKING_TYPES,
  PRICING_DURATIONS,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useExploreFilterStore } from '@/store/exploreFilter.store';
import type { ParkingType, PricingDuration } from '@/types/TypesDomain';

/** Preset search radius choices in km (`undefined` = no distance cap). */
const RADIUS_OPTIONS: readonly (number | undefined)[] = [undefined, 0.5, 1, 2, 3, 5];

/** Filter chips mapping domain `PARKING_TYPES` to user-facing labels. */
const PARKING_TYPE_OPTIONS: readonly {
  value: typeof PARKING_TYPES.ALL | ParkingType;
  label: string;
}[] = [
  { value: PARKING_TYPES.ALL, label: MESSAGES.explore.FILTERS_TYPE_ALL },
  { value: PARKING_TYPES.HOME, label: MESSAGES.explore.FILTERS_TYPE_HOME },
  { value: PARKING_TYPES.COMMERCIAL, label: MESSAGES.explore.FILTERS_TYPE_COMMERCIAL },
];

/** Price-display duration options shown on SpotCard and ExploreMapView pins. */
const DURATION_OPTIONS: readonly { value: PricingDuration; label: string }[] = [
  { value: PRICING_DURATIONS.HOUR, label: MESSAGES.explore.RATE_HOURLY_LABEL },
  { value: PRICING_DURATIONS.DAY, label: MESSAGES.explore.RATE_DAILY_LABEL },
  { value: PRICING_DURATIONS.MONTH, label: MESSAGES.explore.RATE_MONTHLY_LABEL },
];

export interface FilterBottomSheetProps {
  /** Distinct area labels derived from loaded spots (excluding `All areas`). */
  availableAreas: readonly string[];
  /** Number of spots matching the currently selected filters. */
  resultCount: number;
}

/**
 * Slide-up Explore Filter Bottom Sheet (`B2`).
 * Uses a strictly solid opaque surface (`theme.surface`) — never translucent blur —
 * per PullOver's design rules so filter controls remain crisp over map/list content.
 */
export const FilterBottomSheet = forwardRef<BottomSheetModal, FilterBottomSheetProps>(
  function FilterBottomSheet({ availableAreas, resultCount }, ref) {
    const theme = useTheme();
    const snapPoints = useMemo(() => ['78%'], []);

    const vehicleType = useExploreFilterStore((s) => s.vehicleType);
    const area = useExploreFilterStore((s) => s.area);
    const parkingType = useExploreFilterStore((s) => s.parkingType);
    const amenities = useExploreFilterStore((s) => s.amenities);
    const emptyNow = useExploreFilterStore((s) => s.emptyNow);
    const radiusKm = useExploreFilterStore((s) => s.radiusKm);
    const durationFilter = useExploreFilterStore((s) => s.durationFilter);

    const setVehicleType = useExploreFilterStore((s) => s.setVehicleType);
    const setArea = useExploreFilterStore((s) => s.setArea);
    const setParkingType = useExploreFilterStore((s) => s.setParkingType);
    const toggleAmenity = useExploreFilterStore((s) => s.toggleAmenity);
    const setEmptyNow = useExploreFilterStore((s) => s.setEmptyNow);
    const setRadiusKm = useExploreFilterStore((s) => s.setRadiusKm);
    const setDurationFilter = useExploreFilterStore((s) => s.setDurationFilter);
    const resetFilters = useExploreFilterStore((s) => s.resetFilters);

    const areaOptions = useMemo(
      () => [FILTER_DEFAULTS.AREA_ALL, ...availableAreas.filter((a) => a !== FILTER_DEFAULTS.AREA_ALL)],
      [availableAreas],
    );

    const handleClose = useCallback(() => {
      if (ref && typeof ref !== 'function') {
        ref.current?.dismiss();
      }
    }, [ref]);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.45}
        />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{
          backgroundColor: theme.surface,
          borderTopLeftRadius: Radii.xl,
          borderTopRightRadius: Radii.xl,
        }}
        handleIndicatorStyle={{ backgroundColor: theme.textSecondary, width: 42 }}
      >
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Sheet Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: theme.text }]}>
                {MESSAGES.explore.FILTERS_TITLE}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {MESSAGES.explore.FILTERS_SUBTITLE}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={MESSAGES.uiKit.CLOSE_A11Y}
              onPress={handleClose}
              style={[styles.closeBtn, { backgroundColor: theme.buttonSecondary }]}
            >
              <X size={18} color={theme.text} />
            </Pressable>
          </View>

          {/* Vehicle Type */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_VEHICLE_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {[
                { value: VEHICLE_TYPES.CAR, label: MESSAGES.vehicles.TYPE_CAR_LABEL },
                { value: VEHICLE_TYPES.BIKE, label: MESSAGES.vehicles.TYPE_BIKE_LABEL },
              ].map((option) => {
                const selected = vehicleType === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setVehicleType(option.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Parking Type */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_PARKING_TYPE_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {PARKING_TYPE_OPTIONS.map((option) => {
                const selected = parkingType === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setParkingType(option.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Area */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_AREA_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {areaOptions.map((option) => {
                const selected = area === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setArea(option)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Radius */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_RADIUS_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {RADIUS_OPTIONS.map((option) => {
                const selected = radiusKm === option;
                const label =
                  option === undefined ? MESSAGES.explore.FILTERS_RADIUS_ANY : `≤ ${option} km`;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setRadiusKm(option)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Empty Now Toggle */}
          <View
            style={[
              styles.switchRow,
              { backgroundColor: theme.buttonSecondary, borderColor: theme.line },
            ]}
          >
            <View style={styles.switchTextWrap}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>
                {MESSAGES.explore.FILTERS_EMPTY_NOW_LABEL}
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                {MESSAGES.explore.FILTERS_EMPTY_NOW_SUB}
              </Text>
            </View>
            <AppSwitch
              value={emptyNow}
              onValueChange={setEmptyNow}
              accessibilityLabel={MESSAGES.explore.FILTERS_EMPTY_NOW_LABEL}
            />
          </View>

          {/* Amenities */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_AMENITIES_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {AMENITY_CHOICES.map((amenity) => {
                const selected = amenities.includes(amenity);
                return (
                  <Pressable
                    key={amenity}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => toggleAmenity(amenity)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {amenity}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Price Display Duration */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.FILTERS_DURATION_LABEL}
            </Text>
            <View style={styles.chipsRow}>
              {DURATION_OPTIONS.map((option) => {
                const selected = durationFilter === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setDurationFilter(option.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.chipActiveBg : theme.buttonSecondary,
                        borderColor: selected ? theme.chipActiveBg : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.chipActiveText : theme.text },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Footer Actions */}
          <View style={styles.footerRow}>
            <AppButton
              label={MESSAGES.explore.FILTERS_RESET_CTA}
              tone="secondary"
              onPress={resetFilters}
              style={styles.footerBtn}
            />
            <AppButton
              label={`${MESSAGES.explore.FILTERS_APPLY_CTA} (${resultCount})`}
              tone="primary"
              onPress={handleClose}
              style={styles.footerBtnPrimary}
            />
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  switchSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  footerBtn: {
    flex: 1,
  },
  footerBtnPrimary: {
    flex: 1.4,
  },
});
