import { useMemo, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeftRight,
  Calendar,
  Car,
  Check,
  Clock,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import {
  PARKING_TYPES,
  PRICING_DURATIONS,
  ROLES,
  SPOT_AVAILABILITY,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { AMENITY_KEYS, ROLE_NAMES } from '@/constants/ConstantsAppConfig';
import { BottomTabInset, Colors, Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { SpotCard } from '@/modules/explore/components/SpotCard';
import { useAppStore } from '@/store/app.store';
import { useExploreFilterStore } from '@/store/exploreFilter.store';
import { useRoleStore } from '@/store/role.store';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { filterSpots } from '@/utils/spotFilters';

type SortOption = 'recommended' | 'nearest' | 'price' | 'rating';
const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  nearest: 'Nearest first',
  price: 'Lowest price',
  rating: 'Highest rated',
};

const SORT_ORDER: SortOption[] = ['recommended', 'nearest', 'price', 'rating'];

export function ExploreScreen() {
  const router = useRouter();
  const theme = useTheme();

  const role = useRoleStore((s) => s.activeRole);
  const selectedVehicleId = useRoleStore((s) => s.selectedVehicleId);
  const spots = useAppStore((s) => s.spots);
  const vehicles = useAppStore((s) => s.vehicles);
  const savedSpotIds = useAppStore((s) => s.savedSpotIds);
  const toggleSavedSpot = useAppStore((s) => s.toggleSavedSpot);

  const vehicleType = useExploreFilterStore((s) => s.vehicleType);
  const area = useExploreFilterStore((s) => s.area);
  const parkingType = useExploreFilterStore((s) => s.parkingType);
  const amenities = useExploreFilterStore((s) => s.amenities);
  const emptyNow = useExploreFilterStore((s) => s.emptyNow);
  const radiusKm = useExploreFilterStore((s) => s.radiusKm);
  const query = useExploreFilterStore((s) => s.searchQuery);
  const setQuery = useExploreFilterStore((s) => s.setSearchQuery);
  const setVehicleType = useExploreFilterStore((s) => s.setVehicleType);
  const toggleAmenity = useExploreFilterStore((s) => s.toggleAmenity);
  const setEmptyNow = useExploreFilterStore((s) => s.setEmptyNow);
  const resetFilters = useExploreFilterStore((s) => s.resetFilters);

  const filters = useMemo(
    () => ({ vehicleType, area, parkingType, amenities, emptyNow, radiusKm }),
    [vehicleType, area, parkingType, amenities, emptyNow, radiusKm],
  );

  const [durationHours, setDurationHours] = useState(2);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId],
  );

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
          getSpotRate(a, filters.vehicleType, PRICING_DURATIONS.HOUR) -
          getSpotRate(b, filters.vehicleType, PRICING_DURATIONS.HOUR),
      );
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [spots, filters, query, sortBy]);

  const totalSpacesAvailable = useMemo(() => {
    return filteredSpots.reduce((sum, spot) => {
      if (spot.type === PARKING_TYPES.HOME) {
        return sum + (spot.availability === SPOT_AVAILABILITY.EMPTY ? 1 : 0);
      }
      const total =
        filters.vehicleType === VEHICLE_TYPES.CAR
          ? (spot.carTotalBays ?? 0)
          : (spot.bikeTotalBays ?? 0);
      const occupied =
        filters.vehicleType === VEHICLE_TYPES.CAR
          ? (spot.carOccupiedBays ?? 0)
          : (spot.bikeOccupiedBays ?? 0);
      return sum + Math.max(0, total - occupied);
    }, 0);
  }, [filteredSpots, filters.vehicleType]);

  const isCoveredActive = filters.amenities.includes(AMENITY_KEYS.COVERED_ROOF);
  const isEvActive = filters.amenities.includes(AMENITY_KEYS.EV_FAST_CHARGING);
  const isAllActive =
    !isCoveredActive &&
    !isEvActive &&
    !filters.emptyNow &&
    filters.parkingType === PARKING_TYPES.ALL;

  const cycleSort = () => {
    const idx = SORT_ORDER.indexOf(sortBy);
    setSortBy(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  const cycleDuration = () => {
    const options = [1, 2, 4, 8];
    const idx = options.indexOf(durationHours);
    setDurationHours(options[(idx + 1) % options.length]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: BottomTabInset + 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top App Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.brandIcon, { backgroundColor: theme.primary }]}>
              <Text style={styles.brandIconText}>P</Text>
            </View>
            <Text style={[styles.brandName, { color: theme.text }]}>PullOver</Text>
          </View>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => router.push('/modals/role-switcher' as Href)}
              style={[styles.modePill, { backgroundColor: theme.surface }]}
            >
              <ArrowLeftRight size={14} color={theme.text} />
              <Text style={[styles.modeText, { color: theme.text }]}>
                {role === ROLES.DRIVER ? MESSAGES.explore.DRIVER_MODE_LABEL : ROLE_NAMES[role]}
              </Text>
            </Pressable>

            <Pressable
              accessibilityLabel="Open Profile"
              onPress={() => router.push('/(driver)/profile' as Href)}
              style={[styles.avatarBtn, { backgroundColor: theme.surface }]}
            >
              <User size={18} color={theme.text} />
            </Pressable>
          </View>
        </View>

        {/* Heading */}
        <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
          Driver workspace
        </Text>
        <Text style={[styles.heading, { color: theme.text }]}>Explore parking</Text>
        <Text style={[styles.subheading, { color: theme.textSecondary }]}>
          Find a space for an hour or a few days.
        </Text>

        {/* Search Card */}
        <Card style={styles.searchCard}>
          <View style={styles.locationRow}>
            <MapPin size={18} color={theme.textSecondary} />
            <View style={styles.locationInputWrap}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                Location
              </Text>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Koramangala, HSR, Indiranagar..."
                placeholderTextColor={theme.textSecondary}
                style={[styles.locationInput, { color: theme.text }]}
              />
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.backgroundElement }]} />

          <View style={styles.twoColRow}>
            <View style={styles.colItem}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                Date
              </Text>
              <View style={styles.valueRow}>
                <Text style={[styles.fieldValue, { color: theme.text }]}>Today</Text>
                <Calendar size={16} color={theme.textSecondary} />
              </View>
            </View>

            <View style={styles.colItem}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                Start time
              </Text>
              <View style={styles.valueRow}>
                <Text style={[styles.fieldValue, { color: theme.text }]}>Now</Text>
                <Clock size={16} color={theme.textSecondary} />
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.backgroundElement }]} />

          <View style={styles.twoColRow}>
            <Pressable onPress={cycleDuration} style={styles.colItem}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                Duration (tap to change)
              </Text>
              <Text style={[styles.fieldValue, { color: theme.text }]}>
                {durationHours} {durationHours === 1 ? 'hour' : 'hours'}
              </Text>
            </Pressable>

            <Pressable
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
                Vehicle (tap to switch)
              </Text>
              <View style={styles.valueRow}>
                <Text style={[styles.fieldValue, { color: theme.text }]}>
                  {filters.vehicleType === VEHICLE_TYPES.CAR
                    ? MESSAGES.vehicles.TYPE_CAR_LABEL
                    : MESSAGES.vehicles.TYPE_BIKE_LABEL}
                </Text>
                <Car size={16} color={theme.textSecondary} />
              </View>
            </Pressable>
          </View>

          <AppButton
            label="Search parking"
            tone="primary"
            icon={<Search size={18} color={theme.onPrimary} />}
            onPress={() => setViewMode('list')}
            style={styles.searchBtn}
          />
        </Card>

        {/* Filter Chips */}
        <View style={styles.chipsWrap}>
          <Pressable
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
              Covered
            </Text>
          </Pressable>

          <Pressable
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
              EV charging
            </Text>
          </Pressable>

          <Pressable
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
              Available only
            </Text>
          </Pressable>
        </View>

        {/* Results Header + Sort + View Toggle */}
        <Text style={[styles.resultsTitle, { color: theme.text }]}>
          Parking results
        </Text>
        <Text style={[styles.resultsMeta, { color: theme.textSecondary }]}>
          {filteredSpots.length} locations · {totalSpacesAvailable} spaces available
        </Text>

        <View style={styles.controlsRow}>
          <Pressable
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
              onPress={() => setViewMode('list')}
              style={[
                styles.segmentBtn,
                viewMode === 'list' && { backgroundColor: theme.buttonSecondary },
              ]}
            >
              <List size={15} color={theme.text} />
              <Text style={[styles.segmentText, { color: theme.text }]}>List</Text>
            </Pressable>

            <Pressable
              onPress={() => setViewMode('map')}
              style={[
                styles.segmentBtn,
                viewMode === 'map' && { backgroundColor: theme.buttonSecondary },
              ]}
            >
              <MapIcon size={15} color={theme.text} />
              <Text style={[styles.segmentText, { color: theme.text }]}>Map</Text>
            </Pressable>
          </View>
        </View>

        {/* Results List or Map Preview */}
        {viewMode === 'list' ? (
          <View style={styles.resultsList}>
            {filteredSpots.length === 0 ? (
              <Card>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  No spots match your filters
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  Try clearing your search or switching vehicle type.
                </Text>
              </Card>
            ) : (
              filteredSpots.map((spot) => (
                <SpotCard
                  key={spot.id}
                  spot={spot}
                  vehicle={activeVehicle}
                  isSaved={savedSpotIds.includes(spot.id)}
                  onToggleSave={() => toggleSavedSpot(spot.id)}
                  onPress={() => router.push(`/spot/${spot.id}` as Href)}
                />
              ))
            )}
          </View>
        ) : (
          <Card style={styles.mapCard}>
            <Text style={[styles.mapTitle, { color: theme.text }]}>
              Nearby Parking Pins
            </Text>
            <Text style={[styles.mapSub, { color: theme.textSecondary }]}>
              Tap a pin to view spot details & cash pricing
            </Text>
            <View style={styles.pinsGrid}>
              {filteredSpots.map((spot) => {
                const rate = getSpotRate(spot, filters.vehicleType, PRICING_DURATIONS.HOUR);
                return (
                  <Pressable
                    key={spot.id}
                    onPress={() => router.push(`/spot/${spot.id}` as Href)}
                    style={[
                      styles.mapPin,
                      { backgroundColor: theme.primary },
                    ]}
                  >
                    <MapPin size={14} color={theme.onPrimary} />
                    <Text style={styles.mapPinText}>
                      {spot.area} · {formatMoney(rate)}/hr
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        )}
      </ScrollView>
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
    borderRadius: 999,
  },
  modeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    marginTop: 4,
  },
  fieldValue: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    marginTop: 2,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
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
  },
  sortSelect: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  resultsList: {
    gap: 12,
    marginTop: 14,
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
  mapCard: {
    marginTop: 14,
    gap: 10,
  },
  mapTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
  },
  mapSub: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  pinsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  mapPin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  mapPinText: {
    color: Colors.light.onPrimary,
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
});
