import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { computeBarRatio } from '@/utils/hostAnalytics';
import { formatMoney } from '@/utils/formatters';

/** Single data bar displayed inside `AnalyticsBarChart`. */
export interface AnalyticsBarDatum {
  key: string;
  label: string;
  value: number;
  highlighted?: boolean;
}

interface AnalyticsBarChartProps {
  title: string;
  subtitle?: string;
  items: readonly AnalyticsBarDatum[];
  /** Optional tap handler when bars represent selectable periods (e.g. months). */
  onBarPress?: (key: string) => void;
}

/** Fixed maximum visual bar height in pixels for consistent chart proportions. */
const MAX_BAR_HEIGHT = 112;

/**
 * Lightweight, zero-dependency vertical bar chart for monthly and weekly cash earnings.
 * Uses `TabularNums`, theme tokens, and proportional heights via `computeBarRatio`.
 */
export function AnalyticsBarChart({
  title,
  subtitle,
  items,
  onBarPress,
}: AnalyticsBarChartProps) {
  const theme = useTheme();
  const maxValue = items.reduce((max, item) => Math.max(max, item.value), 0);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={styles.chartRow}>
        {items.map((item) => {
          const ratio = computeBarRatio(item.value, maxValue);
          const barHeight = Math.round(ratio * MAX_BAR_HEIGHT);
          const barColor = item.highlighted ? theme.primary : theme.buttonSecondary;

          return (
            <Pressable
              key={item.key}
              disabled={!onBarPress}
              accessibilityRole={onBarPress ? 'button' : undefined}
              accessibilityLabel={`${item.label}: ${formatMoney(item.value)}`}
              onPress={() => onBarPress?.(item.key)}
              style={({ pressed }) => [
                styles.barColumn,
                pressed && onBarPress ? styles.pressed : undefined,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.barValue, TabularNums, { color: theme.textSecondary }]}
              >
                {formatMoney(item.value)}
              </Text>
              <View style={[styles.barTrack, { backgroundColor: theme.background }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: barHeight,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.barLabel,
                  { color: item.highlighted ? theme.text : theme.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
  },
  header: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barValue: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
  },
  barTrack: {
    width: '100%',
    height: MAX_BAR_HEIGHT,
    borderRadius: Radii.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: Radii.sm,
  },
  barLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.72,
  },
});
