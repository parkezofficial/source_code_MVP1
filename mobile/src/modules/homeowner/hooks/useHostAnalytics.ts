import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { hostService } from '@/services/host.service';
import {
  getPeakWeek,
  summarizeAnalyticsOverview,
} from '@/utils/hostAnalytics';

/** Segmented view mode for the Private Space Owner Analytics screen. */
export type AnalyticsViewMode = 'overview' | 'monthly';

/** Shared TanStack Query key for the authenticated owner's analytics dataset. */
export const HOST_ANALYTICS_QUERY_KEY = ['host', 'analytics'] as const;

/**
 * Fetches aggregated monthly & weekly occupancy/earnings analytics via `hostService`.
 * Uses session-scoped `GET /api/v1/host/analytics` with runtime Zod validation.
 */
export function useHostAnalyticsQuery() {
  return useQuery({
    queryKey: HOST_ANALYTICS_QUERY_KEY,
    queryFn: () => hostService.getHostAnalytics(),
  });
}

/**
 * ViewModel hook for `HostAnalyticsScreen`:
 * - Fetches analytics data via TanStack Query
 * - Manages `overview` (All Months) vs. `monthly` (Weekly breakdown) view switching
 * - Computes derived KPI summaries and peak week cleanly outside the screen component
 */
export function useHostAnalyticsView() {
  const query = useHostAnalyticsQuery();
  const [viewMode, setViewMode] = useState<AnalyticsViewMode>('overview');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);

  const months = useMemo(() => query.data?.months ?? [], [query.data]);

  const overview = useMemo(() => summarizeAnalyticsOverview(months), [months]);

  // Default to the most recent month (index 0) when the user switches to Monthly View
  const activeMonth = useMemo(() => {
    if (months.length === 0) return null;
    if (selectedMonthKey) {
      return months.find((m) => m.monthKey === selectedMonthKey) ?? months[0];
    }
    return months[0];
  }, [months, selectedMonthKey]);

  const peakWeek = useMemo(
    () => (activeMonth ? getPeakWeek(activeMonth.weeklyBreakdown) : null),
    [activeMonth],
  );

  /** Jumps directly from an All-Months row into that specific month's weekly breakdown. */
  const handleSelectMonth = (monthKey: string) => {
    setSelectedMonthKey(monthKey);
    setViewMode('monthly');
  };

  return {
    query,
    months,
    overview,
    viewMode,
    setViewMode,
    activeMonth,
    peakWeek,
    handleSelectMonth,
    selectMonthKey: setSelectedMonthKey,
  };
}
