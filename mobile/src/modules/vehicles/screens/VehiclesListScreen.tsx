import { useEffect, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bike, CarFront, Check, Pencil, Plus } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CONST_VEHICLE_ALL, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { BottomTabInset, Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useVehiclesQuery } from '@/modules/vehicles/hooks/useVehicles';
import { useRoleStore } from '@/store/role.store';
import type { VehicleType } from '@/types/TypesDomain';

type VehicleFilter = typeof CONST_VEHICLE_ALL | VehicleType;

const VEHICLE_FILTER_OPTIONS: readonly VehicleFilter[] = [
  CONST_VEHICLE_ALL,
  VEHICLE_TYPES.CAR,
  VEHICLE_TYPES.BIKE,
];

/**
 * Driver garage screen: lists registered vehicles, filters by Car/Bike,
 * selects the active vehicle for Smart Fit checks, and opens Add/Edit forms.
 */
export function VehiclesListScreen() {
  const router = useRouter();
  const theme = useTheme();

  const { data: vehicles = [], isLoading, isError, isRefetching, refetch } = useVehiclesQuery();
  const storedVehicleId = useRoleStore((s) => s.selectedVehicleId);
  const setSelectedVehicleId = useRoleStore((s) => s.setSelectedVehicleId);

  const selectedVehicleId =
    vehicles.find((v) => v.id === storedVehicleId)?.id ?? vehicles[0]?.id ?? null;

  useEffect(() => {
    if (selectedVehicleId && selectedVehicleId !== storedVehicleId) {
      setSelectedVehicleId(selectedVehicleId);
    }
  }, [selectedVehicleId, storedVehicleId, setSelectedVehicleId]);

  const [filter, setFilter] = useState<VehicleFilter>(CONST_VEHICLE_ALL);

  const visibleVehicles = vehicles.filter((v) =>
    filter === CONST_VEHICLE_ALL ? true : v.type === filter,
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: BottomTabInset + 36 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <ScreenHeader
          title={MESSAGES.vehicles.LIST_TITLE}
          subtitle={MESSAGES.vehicles.LIST_SUBTITLE}
        />

        <View style={styles.filterRow}>
          {VEHICLE_FILTER_OPTIONS.map((item) => {
            const active = filter === item;
            const label =
              item === CONST_VEHICLE_ALL
                ? MESSAGES.vehicles.FILTER_ALL
                : item === VEHICLE_TYPES.CAR
                  ? MESSAGES.vehicles.FILTER_CARS
                  : MESSAGES.vehicles.FILTER_BIKES;

            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.buttonDark : theme.surface,
                    borderColor: active ? theme.buttonDark : theme.backgroundElement,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? theme.background : theme.text },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <View style={styles.stateWrap}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : isError ? (
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {MESSAGES.vehicles.LOAD_ERROR_TITLE}
            </Text>
            <AppButton
              label={MESSAGES.vehicles.RETRY_CTA}
              tone="secondary"
              onPress={() => void refetch()}
            />
          </Card>
        ) : visibleVehicles.length === 0 ? (
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {vehicles.length === 0
                ? MESSAGES.vehicles.EMPTY_TITLE
                : MESSAGES.vehicles.EMPTY_FILTER_TITLE}
            </Text>
            <Text style={[styles.stateBody, { color: theme.textSecondary }]}>
              {vehicles.length === 0
                ? MESSAGES.vehicles.EMPTY_BODY
                : MESSAGES.vehicles.EMPTY_FILTER_BODY}
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {visibleVehicles.map((vehicle) => {
              const isSelected = vehicle.id === selectedVehicleId;
              const Icon = vehicle.type === VEHICLE_TYPES.BIKE ? Bike : CarFront;

              return (
                <Pressable
                  key={vehicle.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelectedVehicleId(vehicle.id)}
                >
                  <Card
                    style={[
                      styles.vehicleCard,
                      isSelected && {
                        borderColor: theme.primary,
                        borderWidth: 2,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.iconBox,
                        {
                          backgroundColor: isSelected
                            ? theme.primary
                            : theme.buttonSecondary,
                        },
                      ]}
                    >
                      <Icon
                        size={22}
                        color={isSelected ? theme.onPrimary : theme.text}
                      />
                    </View>

                    <View style={styles.body}>
                      <View style={styles.titleRow}>
                        <Text style={[styles.name, { color: theme.text }]}>
                          {vehicle.name}
                        </Text>
                        {isSelected ? (
                          <Pill label={MESSAGES.vehicles.ACTIVE_BADGE} tone="primary" />
                        ) : null}
                      </View>
                      <Text style={[styles.meta, { color: theme.textSecondary }]}>
                        {vehicle.category} · {vehicle.color} · {vehicle.plate}
                      </Text>
                      <Text style={[styles.dims, { color: theme.textSecondary }]}>
                        {vehicle.lengthM.toFixed(2)}m × {vehicle.widthM.toFixed(2)}m ×{' '}
                        {vehicle.heightM.toFixed(2)}m
                      </Text>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={MESSAGES.vehicles.EDIT_A11Y(vehicle.name)}
                      onPress={(event) => {
                        event.stopPropagation();
                        router.push({
                          pathname: '/vehicle/form',
                          params: { id: vehicle.id },
                        } as Href);
                      }}
                      style={[styles.editBtn, { backgroundColor: theme.buttonSecondary }]}
                    >
                      <Pencil size={15} color={theme.text} />
                    </Pressable>

                    <View
                      style={[
                        styles.radio,
                        {
                          backgroundColor: isSelected ? theme.primary : 'transparent',
                          borderColor: isSelected ? theme.primary : theme.textSecondary,
                        },
                      ]}
                    >
                      {isSelected ? (
                        <Check size={14} color={theme.onPrimary} strokeWidth={3} />
                      ) : null}
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}

        <AppButton
          label={MESSAGES.vehicles.ADD_VEHICLE_CTA}
          tone="primary"
          icon={<Plus size={18} color={theme.onPrimary} />}
          onPress={() => router.push('/vehicle/form' as Href)}
          style={styles.addBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8 },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 14 },
  filterPill: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  filterText: { fontFamily: Fonts.bodySemiBold, fontSize: 13 },
  stateWrap: { paddingVertical: 48, alignItems: 'center' },
  stateCard: { gap: 10, paddingVertical: 20 },
  stateTitle: { fontFamily: Fonts.bodyBold, fontSize: 15 },
  stateBody: { fontFamily: Fonts.body, fontSize: 13, lineHeight: 19 },
  list: { gap: 12 },
  vehicleCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: Fonts.bodyBold, fontSize: 15 },
  meta: { fontFamily: Fonts.body, fontSize: 12 },
  dims: { fontFamily: Fonts.bodyMedium, fontSize: 12, marginTop: 2 },
  editBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: { marginTop: 18 },
});
