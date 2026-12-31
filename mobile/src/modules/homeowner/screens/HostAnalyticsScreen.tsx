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
import {
  CalendarCheck2,
  CalendarX2,
  IndianRupee,
  Lock,
  TrendingUp,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionTitle } from '@/components/SectionTitle';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  AnalyticsBarChart,
  type AnalyticsBarDatum,
} from '@/modules/homeowner/components/AnalyticsBarChart';
import { AnalyticsMonthCard } from '@/modules/homeowner/components/AnalyticsMonthCard';
import {
  useHostAnalyticsView,
  type AnalyticsViewMode,
} from '@/modules/homeowner/hooks/useHostAnalytics';
import { computeOccupancyPercent } from '@/utils/hostAnalytics';
import { formatMoney } from '@/utils/formatters';

/**
 * Private Space Owner Analytics Screen (`/(homeowner)/analytics`):
 * - All-Months Overview: total cash earned, times occupied, empty days, average occupancy %,
 *   interactive monthly earnings bar chart, and tappable monthly cards.
 * - Monthly View: month selector pills + week-by-week cash earnings bar chart & rows
 *   (showing each week's cash earned, occupied count, empty days, and peak week badge).
 * - Inherits `(homeowner)/_layout.tsx` Personal-scope guard and consumes Zod-validated
 *   session-scoped analytics with zero driver PII.
 */
export function HostAnalyticsScreen() {
  const theme = useTheme();
  const {
    query,
    months,
    overview,
    viewMode,
    setViewMode,
    activeMonth,
    peakWeek,
    handleSelectMonth,
    selectMonthKey,
  } = useHostAnalyticsView();

  const viewTabs: readonly { key: AnalyticsViewMode; label: string }[] = [
    { key: 'overview', label: MESSAGES.homeowner.ANALYTICS_TAB_OVERVIEW },
    { key: 'monthly', label: MESSAGES.homeowner.ANALYTICS_TAB_MONTHLY },
  ];

  // Build chronological (oldest -> newest) chart bars for All-Months Overview
  const overviewBars: AnalyticsBarDatum[] = months
    .slice()
    .reverse()
    .map((m, idx, arr) => ({
      key: m.monthKey,
      label: m.shortLabel,
      value: m.cashEarned,
      highlighted: idx === arr.length - 1,
    }));

  // Build Week 1..Week 4 chart bars for the selected month in Monthly View
  const weeklyBars: AnalyticsBarDatum[] = activeMonth
    ? activeMonth.weeklyBreakdown.map((week) => ({
        key: String(week.weekNumber),
        label: `W${week.weekNumber}`,
        value: week.cashEarned,
        highlighted: peakWeek?.weekNumber === week.weekNumber,
      }))
    : [];

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.homeowner.ANALYTICS_TITLE}
          subtitle={MESSAGES.homeowner.ANALYTICS_SUBTITLE}
          showBack
        />
      </View>

      {query.isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>
            {MESSAGES.homeowner.ANALYTICS_LOADING}
          </Text>
        </View>
      ) : query.isError ? (
        <View style={styles.centerState}>
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {MESSAGES.homeowner.ANALYTICS_ERROR_TITLE}
            </Text>
            <AppButton
              label={MESSAGES.homeowner.RETRY_CTA}
              onPress={() => void query.refetch()}
            />
          </Card>
        </View>
      ) : months.length === 0 ? (
        <View style={styles.centerState}>
          <Card style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {MESSAGES.homeowner.ANALYTICS_EMPTY_TITLE}
            </Text>
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              {MESSAGES.homeowner.ANALYTICS_EMPTY_BODY}
            </Text>
          </Card>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
              tintColor={theme.primary}
            />
          }
        >
          {/* Segmented Mode Switch: All Months vs. Monthly View (Weekly Breakdown) */}
          <View style={[styles.segmentTrack, { backgroundColor: theme.buttonSecondary }]}>
            {viewTabs.map((tab) => {
              const active = viewMode === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setViewMode(tab.key)}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: theme.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? theme.onPrimary : theme.textSecondary },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {viewMode === 'overview' ? (
            <>
              {/* 2x2 KPI Summary Grid */}
              <View style={styles.kpiGrid}>
                <Card style={styles.kpiCard}>
                  <IndianRupee size={16} color={theme.success} />
                  <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                    {formatMoney(overview.totalCashEarned)}
                  </Text>
                  <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.ANALYTICS_TOTAL_EARNED}
                  </Text>
                </Card>

                <Card style={styles.kpiCard}>
                  <TrendingUp size={16} color={theme.cobalt} />
                  <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                    {overview.averageOccupancyPercent}%
                  </Text>
                  <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.ANALYTICS_OCCUPANCY_RATE}
                  </Text>
                </Card>

                <Card style={styles.kpiCard}>
                  <CalendarCheck2 size={16} color={theme.successDark} />
                  <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                    {overview.totalOccupiedCount}
                  </Text>
                  <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.ANALYTICS_TOTAL_OCCUPIED}
                  </Text>
                </Card>

                <Card style={styles.kpiCard}>
                  <CalendarX2 size={16} color={theme.warningText} />
                  <Text style={[styles.kpiValue, TabularNums, { color: theme.text }]}>
                    {overview.totalEmptyDays}
                  </Text>
                  <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.ANALYTICS_TOTAL_EMPTY_DAYS}
                  </Text>
                </Card>
              </View>

              {/* Monthly Earnings Bar Chart */}
              <AnalyticsBarChart
                title={MESSAGES.homeowner.ANALYTICS_MONTHLY_CHART_TITLE}
                subtitle={MESSAGES.homeowner.ANALYTICS_MONTH_TAP_HINT}
                items={overviewBars}
                onBarPress={handleSelectMonth}
              />

              {/* Month-by-Month Cards */}
              <SectionTitle title={MESSAGES.homeowner.ANALYTICS_MONTHLY_LIST_TITLE} />
              <View style={styles.stack}>
                {months.map((month) => (
                  <AnalyticsMonthCard
                    key={month.monthKey}
                    month={month}
                    onPress={handleSelectMonth}
                  />
                ))}
              </View>
            </>
          ) : activeMonth ? (
            <>
              {/* Month Selector Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.monthChipRow}
              >
                {months.map((month) => {
                  const selected = month.monthKey === activeMonth.monthKey;
                  return (
                    <Pressable
                      key={month.monthKey}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => selectMonthKey(month.monthKey)}
                      style={[
                        styles.monthChip,
                        {
                          backgroundColor: selected ? theme.chipActiveBg : theme.surface,
                          borderColor: selected ? theme.chipActiveBg : theme.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.monthChipText,
                          { color: selected ? theme.chipActiveText : theme.text },
                        ]}
                      >
                        {month.shortLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Selected Month Hero Card */}
              <Card style={styles.monthHeroCard}>
                <View style={styles.monthHeroTop}>
                  <View style={styles.monthHeroMeta}>
                    <Text style={[styles.monthHeroTitle, { color: theme.text }]}>
                      {activeMonth.label}
                    </Text>
                    <Text
                      style={[
                        styles.monthHeroCash,
                        TabularNums,
                        { color: theme.successDark },
                      ]}
                    >
                      {formatMoney(activeMonth.cashEarned)}
                    </Text>
                  </View>
                  {peakWeek ? (
                    <Pill
                      label={MESSAGES.homeowner.ANALYTICS_PEAK_WEEK_BADGE(peakWeek.label)}
                      tone="primary"
                    />
                  ) : null}
                </View>

                <View style={styles.badgeWrap}>
                  <Pill
                    label={MESSAGES.homeowner.ANALYTICS_OCCUPIED_STAT(
                      activeMonth.occupiedCount,
                    )}
                    tone="good"
                  />
                  <Pill
                    label={MESSAGES.homeowner.ANALYTICS_EMPTY_DAYS_STAT(
                      activeMonth.emptyDays,
                    )}
                    tone="warning"
                  />
                  <Pill
                    label={`${computeOccupancyPercent(
                      activeMonth.emptyDays,
                      activeMonth.totalDays,
                    )}%`}
                    tone="soft"
                  />
                </View>
              </Card>

              {/* Weekly Cash Bar Chart */}
              <AnalyticsBarChart
                title={MESSAGES.homeowner.ANALYTICS_WEEKLY_CHART_TITLE(activeMonth.label)}
                items={weeklyBars}
              />

              {/* Week-by-Week Breakdown Rows */}
              <SectionTitle title={MESSAGES.homeowner.ANALYTICS_WEEKLY_LIST_TITLE} />
              <View style={styles.stack}>
                {activeMonth.weeklyBreakdown.map((week) => {
                  const isPeak = peakWeek?.weekNumber === week.weekNumber;
                  return (
                    <Card key={week.weekNumber} style={styles.weekCard}>
                      <View style={styles.weekTop}>
                        <View style={styles.weekInfo}>
                          <Text style={[styles.weekTitle, { color: theme.text }]}>
                            {week.label}
                          </Text>
                          <Text style={[styles.weekRange, { color: theme.textSecondary }]}>
                            {week.dateRange}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.weekCash,
                            TabularNums,
                            { color: isPeak ? theme.successDark : theme.text },
                          ]}
                        >
                          {formatMoney(week.cashEarned)}
                        </Text>
                      </View>
                      <View style={styles.badgeWrap}>
                        <Pill
                          label={MESSAGES.homeowner.ANALYTICS_OCCUPIED_STAT(
                            week.occupiedCount,
                          )}
                          tone="soft"
                        />
                        <Pill
                          label={MESSAGES.homeowner.ANALYTICS_EMPTY_DAYS_STAT(
                            week.emptyDays,
                          )}
                          tone="soft"
                        />
                      </View>
                    </Card>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Aggregated Data Privacy Footnote */}
          <Card style={styles.privacyCard}>
            <View style={styles.privacyRow}>
              <Lock size={15} color={theme.textSecondary} />
              <Text style={[styles.privacyText, { color: theme.textSecondary }]}>
                {MESSAGES.homeowner.ANALYTICS_PRIVACY_NOTE}
              </Text>
            </View>
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  stateCard: {
    width: '100%',
    gap: 12,
  },
  stateTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    // Keep bottom cards clear of the overlaid FloatingTabBar.
    paddingBottom: 140,
    gap: 16,
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.sm,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    gap: 6,
  },
  kpiValue: {
    fontFamily: Fonts.heading,
    fontSize: 22,
  },
  kpiLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  stack: {
    gap: 12,
  },
  monthChipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  monthChip: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  monthHeroCard: {
    gap: 12,
  },
  monthHeroTop: {
    flexDirection: 'row',
    // Wrap peak week pill cleanly inside the card on compact widths.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthHeroMeta: {
    flex: 1,
    gap: 2,
  },
  monthHeroTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  monthHeroCash: {
    fontFamily: Fonts.heading,
    fontSize: 28,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  weekCard: {
    gap: 10,
  },
  weekTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  weekInfo: {
    flex: 1,
    gap: 2,
  },
  weekTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  weekRange: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  weekCash: {
    fontFamily: Fonts.heading,
    fontSize: 17,
  },
  privacyCard: {
    paddingVertical: 12,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  privacyText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
});
