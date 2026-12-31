import type {
  HostMonthlyAnalyticsDTO,
  HostWeeklyEarningDTO,
} from '@/types/TypesApi';

/** Aggregated multi-month totals computed for the Analytics All-Months overview. */
export interface HostAnalyticsOverview {
  totalCashEarned: number;
  totalOccupiedCount: number;
  totalEmptyDays: number;
  averageOccupancyPercent: number;
}

/**
 * Computes a month's occupancy percentage (0–100) from its empty days vs. total calendar days.
 * Clamped safely so malformed or edge-case day counts never produce negative or >100% values.
 */
export function computeOccupancyPercent(emptyDays: number, totalDays: number): number {
  if (totalDays <= 0) return 0;
  const activeDays = Math.max(0, totalDays - Math.max(0, emptyDays));
  return Math.min(100, Math.round((activeDays / totalDays) * 100));
}

/**
 * Summarizes cash earnings, occupied session counts, empty days, and average occupancy
 * across all returned months for the top KPI strip on `HostAnalyticsScreen`.
 */
export function summarizeAnalyticsOverview(
  months: readonly HostMonthlyAnalyticsDTO[],
): HostAnalyticsOverview {
  if (months.length === 0) {
    return {
      totalCashEarned: 0,
      totalOccupiedCount: 0,
      totalEmptyDays: 0,
      averageOccupancyPercent: 0,
    };
  }

  let totalCashEarned = 0;
  let totalOccupiedCount = 0;
  let totalEmptyDays = 0;
  let totalDays = 0;

  for (const month of months) {
    totalCashEarned += month.cashEarned;
    totalOccupiedCount += month.occupiedCount;
    totalEmptyDays += month.emptyDays;
    totalDays += month.totalDays;
  }

  return {
    totalCashEarned,
    totalOccupiedCount,
    totalEmptyDays,
    averageOccupancyPercent: computeOccupancyPercent(totalEmptyDays, totalDays),
  };
}

/**
 * Finds the highest-earning week inside a month's weekly breakdown (or `null` if empty).
 * Used to highlight the owner's peak earning week in Monthly View.
 */
export function getPeakWeek(
  weeks: readonly HostWeeklyEarningDTO[],
): HostWeeklyEarningDTO | null {
  if (weeks.length === 0) return null;
  return weeks.reduce((best, current) =>
    current.cashEarned > best.cashEarned ? current : best,
  );
}

/**
 * Computes a safe visual bar fill ratio (`0`–`1`) relative to the highest value in a chart,
 * applying a small non-zero minimum (`0.08`) when `value > 0` so low-earning bars remain visible.
 */
export function computeBarRatio(value: number, maxValue: number): number {
  if (value <= 0 || maxValue <= 0) return 0;
  return Math.min(1, Math.max(0.08, value / maxValue));
}
