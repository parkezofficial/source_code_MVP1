import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Download } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CONST_VEHICLE_ALL, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, Spacing, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { ParkingLogRow } from '@/modules/homeowner/components/ParkingLogRow';
import {
  computeMonthlyCashSummary,
  useExportHostLogsMutation,
  useHostLogsQuery,
  type VehicleLogFilter,
} from '@/modules/homeowner/hooks/useHomeowner';
import { isMockApiEnabled } from '@/services/api/client';
import type { ParkingRecord } from '@/types/TypesDomain';
import { formatMoney } from '@/utils/formatters';

const FILTER_OPTIONS: readonly { key: VehicleLogFilter; label: string }[] = [
  { key: CONST_VEHICLE_ALL, label: MESSAGES.homeowner.LOG_FILTER_ALL },
  { key: VEHICLE_TYPES.CAR, label: MESSAGES.homeowner.LOG_FILTER_CAR },
  { key: VEHICLE_TYPES.BIKE, label: MESSAGES.homeowner.LOG_FILTER_BIKE },
];

/**
 * Private Space Owner Parking Log Screen (`C5` & `C7`):
 * Displays the monthly offline cash summary, All/Car/Bike filter chips,
 * CSV report export, and a virtualized vehicle history list.
 */
export function ParkingLogScreen() {
  const theme = useTheme();
  const [vehicleFilter, setVehicleFilter] = useState<VehicleLogFilter>(CONST_VEHICLE_ALL);
  const logsQuery = useHostLogsQuery(vehicleFilter);
  const exportCsv = useExportHostLogsMutation();

  const records = useMemo(() => logsQuery.data?.items ?? [], [logsQuery.data?.items]);
  const summary = useMemo(() => computeMonthlyCashSummary(records), [records]);

  const handleExportCsv = () => {
    exportCsv.mutate(vehicleFilter, {
      onSuccess: async (result) => {
        if (__DEV__ && isMockApiEnabled()) {
          await Share.share({
            message: `PullOver Parking Log CSV (${vehicleFilter}): ${result.downloadUrl}`,
          }).catch(() => undefined);
          return;
        }
        const canOpen = await Linking.canOpenURL(result.downloadUrl);
        if (canOpen) {
          await Linking.openURL(result.downloadUrl);
        }
      },
    });
  };

  const renderItem = ({ item }: { item: ParkingRecord }) => (
    <ParkingLogRow record={item} />
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.homeowner.LOG_TITLE}
          subtitle={MESSAGES.homeowner.LOG_SUBTITLE}
        />
      </View>

      {logsQuery.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.text} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {MESSAGES.homeowner.LOADING_LOGS}
          </Text>
        </View>
      ) : logsQuery.isError ? (
        <View style={styles.padded}>
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {MESSAGES.network.GENERIC_ERROR}
            </Text>
            <AppButton
              label={MESSAGES.homeowner.RETRY_CTA}
              tone="primary"
              onPress={() => void logsQuery.refetch()}
            />
          </Card>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={logsQuery.isRefetching}
              onRefresh={() => void logsQuery.refetch()}
              tintColor={theme.text}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* Monthly Cash Summary Card */}
              <Card style={[styles.summaryCard, { backgroundColor: theme.darkCard }]}>
                <View style={styles.summaryTop}>
                  <View style={styles.summaryCol}>
                    <Text style={[styles.summaryLabel, { color: theme.onDarkMuted }]}>
                      {MESSAGES.homeowner.LOG_MONTHLY_CASH_LABEL}
                    </Text>
                    <Text
                      style={[
                        styles.summaryCash,
                        TabularNums,
                        { color: theme.primary },
                      ]}
                    >
                      {formatMoney(summary.totalCash)}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={MESSAGES.homeowner.LOG_EXPORT_CSV_CTA}
                    disabled={exportCsv.isPending}
                    onPress={handleExportCsv}
                    style={[
                      styles.exportBtn,
                      { backgroundColor: theme.primary },
                      exportCsv.isPending && styles.disabled,
                    ]}
                  >
                    <Download size={15} color={theme.onPrimary} />
                    <Text style={[styles.exportLabel, { color: theme.onPrimary }]}>
                      {exportCsv.isPending
                        ? MESSAGES.homeowner.LOG_EXPORTING_CSV
                        : MESSAGES.homeowner.LOG_EXPORT_CSV_CTA}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.summaryBadges}>
                  <Pill
                    label={`${summary.totalVehicles} ${MESSAGES.homeowner.LOG_VEHICLES_PARKED_LABEL}`}
                    tone="soft"
                  />
                  <Pill label={`Cars: ${summary.carCount}`} tone="blue" />
                  <Pill label={`Bikes: ${summary.bikeCount}`} tone="good" />
                </View>
              </Card>

              {/* All / Car / Bike Filter Chips */}
              <View style={styles.filterRow}>
                {FILTER_OPTIONS.map((option) => {
                  const active = vehicleFilter === option.key;
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => setVehicleFilter(option.key)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active
                            ? theme.chipActiveBg
                            : theme.surface,
                          borderColor: active ? theme.chipActiveBg : theme.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          { color: active ? theme.chipActiveText : theme.text },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          }
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {MESSAGES.homeowner.LOG_EMPTY_TITLE}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                {MESSAGES.homeowner.LOG_EMPTY_BODY}
              </Text>
            </Card>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: Spacing.three,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  loadingText: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  padded: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  stateTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 120,
    gap: Spacing.two,
  },
  listHeader: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  summaryCard: {
    gap: Spacing.three,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  summaryCol: {
    flex: 1,
    gap: 2,
  },
  summaryLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  summaryCash: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  exportBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  exportLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  disabled: {
    opacity: 0.5,
  },
  summaryBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  filterChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  emptyCard: {
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
});
