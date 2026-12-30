import { useCallback, useMemo, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  ArrowLeftRight,
  Calendar,
  Car,
  Check,
  Clock,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Zap,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { AMENITY_KEYS, ROLE_NAMES } from '@/constants/ConstantsAppConfig';
import {
  NOTICE_TONES,
  PARKING_TYPES,
  ROLES,
  SPOT_AVAILABILITY,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { BottomTabInset, Colors, Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { ExploreMapView } from '@/modules/explore/components/ExploreMapView';
import { FilterBottomSheet } from '@/modules/explore/components/FilterBottomSheet';
import { SpotCard } from '@/modules/explore/components/SpotCard';
import {
  countActiveExploreFilters,
  useExploreVehiclesQuery,
  useSpotsQuery,
} from '@/modules/explore/hooks/useExplore';
import { useAppStore } from '@/store/app.store';
import { useExploreFilterStore } from '@/store/exploreFilter.store';
import { useRoleStore } from '@/store/role.store';
import { useUiStore } from '@/store/ui.store';
import { getSpotRate } from '@/utils/pricing';
import { filterSpots } from '@/utils/spotFilters';

type SortOption = 'recommended' | 'nearest' | 'price' | 'rating';

/** Strategy map turning sort keys into localized user-facing labels. */
const SORT_LABELS: Record<SortOption, string> = {
  recommended: MESSAGES.explore.SORT_RECOMMENDED,
  nearest: MESSAGES.explore.SORT_NEAREST,
  price: MESSAGES.explore.SORT_PRICE,
  rating: MESSAGES.explore.SORT_RATING,
};

const SORT_ORDER: readonly SortOption[] = ['recommended', 'nearest', 'price', 'rating'];

/**
 * Driver Tab 1 — Explore & Spot Discovery (`B1`).
 * Fetches spots and vehicles via TanStack Query (`useSpotsQuery`, `useExploreVehiclesQuery`),
 * keeps client filter preferences in `useExploreFilterStore`, and supports List/Map views,
 * the opaque `FilterBottomSheet` (`B2`), and optional GPS "Near me" lookup.
 */
export function ExploreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const filterSheetRef = useRef<BottomSheetModal>(null);

  const role = useRoleStore((s) => s.activeRole);
  const selectedVehicleId = useRoleStore((s) => s.selectedVehicleId);
  const showNotice = useUiStore((s) => s.showNotice);

  // Favourite spot IDs remain in `useAppStore` until Module 4F migrates Favourites to Query.
  const savedSpotIds = useAppStore((s) => s.savedSpotIds);
  const toggleSavedSpot = useAppStore((s) => s.toggleSavedSpot);

  // Filter state owned by Zustand (`exploreFilter.store.ts`).
  const vehicleType = useExploreFilterStore((s) => s.vehicleType);
  const area = useExploreFilterStore((s) => s.area);
  const parkingType = useExploreFilterStore((s) => s.parkingType);
  const amenities = useExploreFilterStore((s) => s.amenities);
  const emptyNow = useExploreFilterStore((s) => s.emptyNow);
  const radiusKm = useExploreFilterStore((s) => s.radiusKm);
  const durationFilter = useExploreFilterStore((s) => s.durationFilter);
  const query = useExploreFilterStore((s) => s.searchQuery);
  const setQuery = useExploreFilterStore((s) => s.setSearchQuery);
  const setVehicleType = useExploreFilterStore((s) => s.setVehicleType);
  const toggleAmenity = useExploreFilterStore((s) => s.toggleAmenity);
  const setEmptyNow = useExploreFilterStore((s) => s.setEmptyNow);
  const resetFilters = useExploreFilterStore((s) => s.resetFilters);

  const [durationHours, setDurationHours] = useState(2);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | undefined>(
    undefined,
  );
  const [locating, setLocating] = useState(false);

  // Server-side query parameters passed to `spotsService.getSpots`.
  const queryParams = useMemo(
    () => ({
      lat: userCoords?.lat,
      lng: userCoords?.lng,
      radiusMeters: radiusKm !== undefined ? Math.round(radiusKm * 1000) : undefined,
      vehicleType,
      parkingType: parkingType === PARKING_TYPES.ALL ? undefined : parkingType,
      emptyNow: emptyNow || undefined,
    }),
    [userCoords, radiusKm, vehicleType, parkingType, emptyNow],
  );

  const {
    data: spotsResponse,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useSpotsQuery(queryParams);
  const { data: vehicles = [] } = useExploreVehiclesQuery();

  const spots = useMemo(() => spotsResponse?.items ?? [], [spotsResponse]);

  const filters = useMemo(
    () => ({ vehicleType, area, parkingType, amenities, emptyNow, radiusKm }),
    [vehicleType, area, parkingType, amenities, emptyNow, radiusKm],
  );

  /** Distinct area list passed into `FilterBottomSheet` so users can pick any available locality. */
  const availableAreas = useMemo(
    () => Array.from(new Set(spots.map((spot) => spot.area))),
    [spots],
  );

  /** Active default vehicle used for Smart Vehicle Fit badges on cards and map preview. */
  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId],
  );

  /** Applies client-side text search, pure `filterSpots` rules, and selected sort order. */
  const filteredSpots = useMemo(() => {
    const base = filterSpots(spots, filters).filter((spot) => {
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        spot.name.toLowerCase().includes(q) ||
        spot.area.toLowerCase().includes(q) ||
        spot.address.toLowerCase().includes(q)
      );
    });

    const sorted = [...base];
    if (sortBy === 'nearest') {
      sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortBy === 'price') {
      sorted.sort(
        (a, b) =>
          getSpotRate(a, filters.vehicleType, durationFilter) -
          getSpotRate(b, filters.vehicleType, durationFilter),
      );
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [spots, filters, query, sortBy, durationFilter]);

  /** Computes total open bays across matching private driveways and commercial quotas. */
  const totalSpacesAvailable = useMemo(() => {
    return filteredSpots.reduce((sum, spot) => {
      if (spot.type === PARKING_TYPES.HOME) {
        return sum + (spot.availability === SPOT_AVAILABILITY.EMPTY ? 1 : 0);
      }
      const available =
        filters.vehicleType === VEHICLE_TYPES.CAR
          ? (spot.carAvailableBays ?? 0)
          : (spot.bikeAvailableBays ?? 0);
      return sum + Math.max(0, available);
    }, 0);
  }, [filteredSpots, filters.vehicleType]);

  const activeFilterCount = useMemo(
    () =>
      countActiveExploreFilters({
        area,
        parkingType,
        amenities,
        emptyNow,
        radiusKm,
        durationFilter,
      }),
    [area, parkingType, amenities, emptyNow, radiusKm, durationFilter],
  );

  const isCoveredActive = filters.amenities.includes(AMENITY_KEYS.COVERED_ROOF);
  const isEvActive = filters.amenities.includes(AMENITY_KEYS.EV_FAST_CHARGING);
  const isAllActive = activeFilterCount === 0;

  const cycleSort = () => {
    const idx = SORT_ORDER.indexOf(sortBy);
    setSortBy(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  const cycleDuration = () => {
    const options = [1, 2, 4, 8];
    const idx = options.indexOf(durationHours);
    setDurationHours(options[(idx + 1) % options.length]);
  };

  /** Requests foreground GPS permission and centers geo-queries on the driver's location. */
  const handleNearMe = useCallback(async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        showNotice(MESSAGES.explore.NEAR_ME_DENIED, NOTICE_TONES.INFO);
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserCoords({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      setSortBy('nearest');
    } catch {
      showNotice(MESSAGES.explore.NEAR_ME_DENIED, NOTICE_TONES.INFO);
    } finally {
      setLocating(false);
    }
  }, [showNotice]);

  const handleOpenFilters = useCallback(() => {
    filterSheetRef.current?.present();
  }, []);

  const vehicleDisplayLabel = activeVehicle
    ? `${activeVehicle.name} (${
        filters.vehicleType === VEHICLE_TYPES.CAR
          ? MESSAGES.vehicles.TYPE_CAR_LABEL
          : MESSAGES.vehicles.TYPE_BIKE_LABEL
      })`
    : filters.vehicleType === VEHICLE_TYPES.CAR
      ? MESSAGES.vehicles.TYPE_CAR_LABEL
      : MESSAGES.vehicles.TYPE_BIKE_LABEL;

  const listHeader = (
    <>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.brandIcon, { backgroundColor: theme.primary }]}>
            <Text style={styles.brandIconText}>{MESSAGES.onboarding.BRAND_MARK}</Text>
          </View>
          <Text style={[styles.brandName, { color: theme.text }]}>
            {MESSAGES.onboarding.BRAND_NAME}
          </Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.navigation.ROLE_SWITCHER_TITLE}
            onPress={() => router.push('/modals/role-switcher' as Href)}
            style={[styles.modePill, { backgroundColor: theme.surface }]}
          >
            <ArrowLeftRight size={14} color={theme.text} />
            <Text style={[styles.modeText, { color: theme.text }]}>
              {role === ROLES.DRIVER ? MESSAGES.explore.DRIVER_MODE_LABEL : ROLE_NAMES[role]}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.explore.OPEN_PROFILE_A11Y}
            onPress={() => router.push('/(driver)/profile' as Href)}
            style={[styles.avatarBtn, { backgroundColor: theme.surface }]}
          >
            <User size={18} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {/* Heading */}
      <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
        {MESSAGES.explore.WORKSPACE_EYEBROW}
      </Text>
      <Text style={[styles.heading, { color: theme.text }]}>
        {MESSAGES.explore.HEADING}
      </Text>
      <Text style={[styles.subheading, { color: theme.textSecondary }]}>
        {MESSAGES.explore.SUBHEADING}
      </Text>

      {/* Search Card */}
      <Card style={styles.searchCard}>
        <View style={styles.locationRow}>
          <MapPin size={18} color={theme.textSecondary} />
          <View style={styles.locationInputWrap}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.LOCATION_LABEL}
            </Text>
            <TextInput
              accessibilityLabel={MESSAGES.explore.LOCATION_LABEL}
              value={query}
              onChangeText={setQuery}
              placeholder={MESSAGES.explore.LOCATION_PLACEHOLDER}
              placeholderTextColor={theme.textSecondary}
              style={[styles.locationInput, { color: theme.text }]}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.explore.NEAR_ME_CTA}
            disabled={locating}
            onPress={handleNearMe}
            style={[
              styles.nearMeBtn,
              {
                backgroundColor: userCoords ? theme.primary : theme.buttonSecondary,
              },
            ]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={theme.text} />
            ) : (
              <>
                <LocateFixed
                  size={14}
                  color={userCoords ? theme.onPrimary : theme.text}
                />
                <Text
                  style={[
                    styles.nearMeText,
                    { color: userCoords ? theme.onPrimary : theme.text },
                  ]}
                >
                  {userCoords ? MESSAGES.explore.NEAR_ME_ACTIVE : MESSAGES.explore.NEAR_ME_CTA}
                </Text>
              </>
            )}
          </Pressable>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.backgroundElement }]} />

        <View style={styles.twoColRow}>
          <View style={styles.colItem}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.DATE_LABEL}
            </Text>
            <View style={styles.valueRow}>
              <Text style={[styles.fieldValue, { color: theme.text }]}>
                {MESSAGES.explore.DATE_TODAY}
              </Text>
              <Calendar size={16} color={theme.textSecondary} />
            </View>
          </View>

          <View style={styles.colItem}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.START_TIME_LABEL}
            </Text>
            <View style={styles.valueRow}>
              <Text style={[styles.fieldValue, { color: theme.text }]}>
                {MESSAGES.explore.START_TIME_NOW}
              </Text>
              <Clock size={16} color={theme.textSecondary} />
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.backgroundElement }]} />

        <View style={styles.twoColRow}>
          <Pressable
            accessibilityRole="button"
            onPress={cycleDuration}
            style={styles.colItem}
          >
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.DURATION_LABEL}
            </Text>
            <Text style={[styles.fieldValue, { color: theme.text }]}>
              {durationHours} {MESSAGES.explore.HOUR_UNIT(durationHours)}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              setVehicleType(
                filters.vehicleType === VEHICLE_TYPES.CAR
                  ? VEHICLE_TYPES.BIKE
                  : VEHICLE_TYPES.CAR,
              )
            }
            style={styles.colItem}
          >
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {MESSAGES.explore.VEHICLE_LABEL}
            </Text>
            <View style={styles.valueRow}>
              <Text
                numberOfLines={1}
                style={[styles.fieldValue, styles.vehicleValueText, { color: theme.text }]}
              >
                {vehicleDisplayLabel}
              </Text>
              <Car size={16} color={theme.textSecondary} />
            </View>
          </Pressable>
        </View>

        <AppButton
          label={MESSAGES.explore.SEARCH_CTA}
          tone="primary"
          icon={<Search size={18} color={theme.onPrimary} />}
          onPress={() => setViewMode('list')}
          style={styles.searchBtn}
        />
      </Card>

      {/* Quick Filter Chips + Full Filter Sheet Trigger */}
      <View style={styles.chipsWrap}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={MESSAGES.explore.FILTERS_BUTTON}
          onPress={handleOpenFilters}
          style={[
            styles.chip,
            {
              backgroundColor: activeFilterCount > 0 ? theme.primary : theme.surface,
              borderColor: activeFilterCount > 0 ? theme.primary : theme.backgroundElement,
            },
          ]}
        >
          <SlidersHorizontal
            size={14}
            color={activeFilterCount > 0 ? theme.onPrimary : theme.text}
          />
          <Text
            style={[
              styles.chipText,
              { color: activeFilterCount > 0 ? theme.onPrimary : theme.text },
            ]}
          >
            {activeFilterCount > 0
              ? `${MESSAGES.explore.FILTERS_BUTTON} (${activeFilterCount})`
              : MESSAGES.explore.FILTERS_BUTTON}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isAllActive }}
          onPress={() => resetFilters()}
          style={[
            styles.chip,
            {
              backgroundColor: isAllActive ? theme.chipActiveBg : theme.surface,
              borderColor: isAllActive ? theme.chipActiveBg : theme.backgroundElement,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              { color: isAllActive ? theme.chipActiveText : theme.text },
            ]}
          >
            {MESSAGES.explore.ALL_SPACES_LABEL}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isCoveredActive }}
          onPress={() => toggleAmenity(AMENITY_KEYS.COVERED_ROOF)}
          style={[
            styles.chip,
            {
              backgroundColor: isCoveredActive ? theme.chipActiveBg : theme.surface,
              borderColor: isCoveredActive ? theme.chipActiveBg : theme.backgroundElement,
            },
          ]}
        >
          <ShieldCheck
            size={14}
            color={isCoveredActive ? theme.chipActiveText : theme.text}
          />
          <Text
            style={[
              styles.chipText,
              { color: isCoveredActive ? theme.chipActiveText : theme.text },
            ]}
          >
            {MESSAGES.explore.COVERED_FILTER_LABEL}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isEvActive }}
          onPress={() => toggleAmenity(AMENITY_KEYS.EV_FAST_CHARGING)}
          style={[
            styles.chip,
            {
              backgroundColor: isEvActive ? theme.chipActiveBg : theme.surface,
              borderColor: isEvActive ? theme.chipActiveBg : theme.backgroundElement,
            },
          ]}
        >
          <Zap size={14} color={isEvActive ? theme.chipActiveText : theme.text} />
          <Text
            style={[
              styles.chipText,
              { color: isEvActive ? theme.chipActiveText : theme.text },
            ]}
          >
            {MESSAGES.explore.EV_FILTER_LABEL}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: filters.emptyNow }}
          onPress={() => setEmptyNow(!filters.emptyNow)}
          style={[
            styles.chip,
            {
              backgroundColor: filters.emptyNow ? theme.chipActiveBg : theme.surface,
              borderColor: filters.emptyNow ? theme.chipActiveBg : theme.backgroundElement,
            },
          ]}
        >
          <Check size={14} color={filters.emptyNow ? theme.chipActiveText : theme.text} />
          <Text
            style={[
              styles.chipText,
              { color: filters.emptyNow ? theme.chipActiveText : theme.text },
            ]}
          >
            {MESSAGES.explore.AVAILABLE_ONLY_LABEL}
          </Text>
        </Pressable>
      </View>

      {/* Results Header + Sort + List/Map Toggle */}
      <Text style={[styles.resultsTitle, { color: theme.text }]}>
        {MESSAGES.explore.RESULTS_TITLE}
      </Text>
      <Text style={[styles.resultsMeta, { color: theme.textSecondary }]}>
        {MESSAGES.explore.RESULTS_META(filteredSpots.length, totalSpacesAvailable)}
      </Text>

      <View style={styles.controlsRow}>
        <Pressable
          accessibilityRole="button"
          onPress={cycleSort}
          style={[
            styles.sortSelect,
            {
              backgroundColor: theme.surface,
              borderColor: theme.backgroundElement,
            },
          ]}
        >
          <Text style={[styles.sortText, { color: theme.text }]}>
            {SORT_LABELS[sortBy]}
          </Text>
        </Pressable>

        <View
          style={[
            styles.segmented,
            {
              backgroundColor: theme.surface,
              borderColor: theme.backgroundElement,
            },
          ]}
        >
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: viewMode === 'list' }}
            onPress={() => setViewMode('list')}
            style={[
              styles.segmentBtn,
              viewMode === 'list' && { backgroundColor: theme.buttonSecondary },
            ]}
          >
            <List size={15} color={theme.text} />
            <Text style={[styles.segmentText, { color: theme.text }]}>
              {MESSAGES.explore.VIEW_LIST}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: viewMode === 'map' }}
            onPress={() => setViewMode('map')}
            style={[
              styles.segmentBtn,
              viewMode === 'map' && { backgroundColor: theme.buttonSecondary },
            ]}
          >
            <MapIcon size={15} color={theme.text} />
            <Text style={[styles.segmentText, { color: theme.text }]}>
              {MESSAGES.explore.VIEW_MAP}
            </Text>
          </Pressable>
        </View>
      </View>
    </>
  );

  /** Renders Loading, Error + Retry, Empty, or Map view inside `FlatList`'s empty slot. */
  const renderEmptyOrAlternativeView = () => {
    if (isLoading) {
      return (
        <Card style={styles.stateCard}>
          <ActivityIndicator size="small" color={theme.text} />
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {MESSAGES.explore.LOADING_SPOTS}
          </Text>
        </Card>
      );
    }

    if (isError) {
      return (
        <Card style={styles.stateCard}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {MESSAGES.explore.ERROR_SPOTS_TITLE}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {MESSAGES.network.GENERIC_ERROR}
          </Text>
          <AppButton
            label={MESSAGES.explore.RETRY_CTA}
            tone="secondary"
            onPress={() => void refetch()}
            style={styles.retryBtn}
          />
        </Card>
      );
    }

    if (viewMode === 'map') {
      return (
        <ExploreMapView
          spots={filteredSpots}
          vehicle={activeVehicle}
          vehicleType={filters.vehicleType}
          durationFilter={durationFilter}
          onSelectSpot={(spotId) => router.push(`/spot/${spotId}` as Href)}
        />
      );
    }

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
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <FlatList
        data={viewMode === 'list' && !isLoading && !isError ? filteredSpots : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: BottomTabInset + 36 },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={theme.text}
          />
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmptyOrAlternativeView()}
        renderItem={({ item: spot }) => (
          <SpotCard
            spot={spot}
            vehicle={activeVehicle}
            vehicleType={filters.vehicleType}
            durationFilter={durationFilter}
            isSaved={savedSpotIds.includes(spot.id)}
            onToggleSave={() => toggleSavedSpot(spot.id)}
            onPress={() => router.push(`/spot/${spot.id}` as Href)}
          />
        )}
      />

      {/* Opaque Filter Bottom Sheet (B2) */}
      <FilterBottomSheet
        ref={filterSheetRef}
        availableAreas={availableAreas}
        resultCount={filteredSpots.length}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconText: {
    color: Colors.light.onPrimary,
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  brandName: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    letterSpacing: -0.5,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  modeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
  },
  heading: {
    fontFamily: Fonts.heading,
    fontSize: 30,
    letterSpacing: -0.7,
    marginTop: 2,
  },
  subheading: {
    fontFamily: Fonts.body,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  searchCard: {
    gap: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationInputWrap: {
    flex: 1,
  },
  nearMeBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nearMeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  fieldLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  locationInput: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    paddingVertical: 2,
  },
  divider: {
    height: 1,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 16,
  },
  colItem: {
    flex: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  fieldValue: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    marginTop: 2,
  },
  vehicleValueText: {
    flex: 1,
  },
  searchBtn: {
    marginTop: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  resultsTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    letterSpacing: -0.4,
    marginTop: 22,
  },
  resultsMeta: {
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
    marginBottom: 14,
  },
  sortSelect: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  sortText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 3,
    gap: 2,
  },
  segmentBtn: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 11,
  },
  segmentText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  separator: {
    height: 12,
  },
  stateCard: {
    alignItems: 'center',
    gap: 8,
  },
  retryBtn: {
    marginTop: 6,
    alignSelf: 'stretch',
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
