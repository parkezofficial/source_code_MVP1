import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import type { HostMonthlyAnalyticsDTO } from '@/types/TypesApi';
import { computeOccupancyPercent } from '@/utils/hostAnalytics';
import { formatMoney } from '@/utils/formatters';

interface AnalyticsMonthCardProps {
  month: HostMonthlyAnalyticsDTO;
  /** Opens the Monthly View weekly breakdown for this month. */
  onPress: (monthKey: string) => void;
}

/**
 * Tappable monthly summary card used in the All-Months Analytics list.
 * Displays cash earned, occupancy percentage, number of times occupied, and empty days.
 */
export function AnalyticsMonthCard({ month, onPress }: AnalyticsMonthCardProps) {
  const theme = useTheme();
  const occupancyPct = computeOccupancyPercent(month.emptyDays, month.totalDays);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${month.label}: ${formatMoney(month.cashEarned)}`}
      onPress={() => onPress(month.monthKey)}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.monthInfo}>
            <Text style={[styles.monthLabel, { color: theme.text }]}>{month.label}</Text>
            <Text style={[styles.cashText, TabularNums, { color: theme.successDark }]}>
              {formatMoney(month.cashEarned)}
            </Text>
          </View>
          <View style={styles.rightCluster}>
            <Pill
              label={`${occupancyPct}%`}
              tone={occupancyPct >= 70 ? 'good' : occupancyPct >= 45 ? 'warning' : 'soft'}
            />
            <ChevronRight size={18} color={theme.textSecondary} />
          </View>
        </View>

        <View style={styles.metricsRow}>
          <Pill
            label={MESSAGES.homeowner.ANALYTICS_OCCUPIED_STAT(month.occupiedCount)}
            tone="soft"
          />
          <Pill
            label={MESSAGES.homeowner.ANALYTICS_EMPTY_DAYS_STAT(month.emptyDays)}
            tone="soft"
          />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    // Wrap gracefully so occupancy pills never overflow on narrow devices.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthInfo: {
    flex: 1,
    gap: 2,
  },
  monthLabel: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  cashText: {
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pressed: {
    opacity: 0.72,
  },
});
