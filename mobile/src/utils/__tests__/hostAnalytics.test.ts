import { hostAnalyticsSchema } from '@/constants/ConstantsValidation';
import {
  installDevMockHandler,
  resetDevMockState,
} from '@/services/__mocks__/devMockHandler';
import { hostService } from '@/services/host.service';
import type { HostMonthlyAnalyticsDTO } from '@/types/TypesApi';
import {
  computeBarRatio,
  computeOccupancyPercent,
  getPeakWeek,
  summarizeAnalyticsOverview,
} from '@/utils/hostAnalytics';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
  ExecutionEnvironment: { StoreClient: 'storeClient' },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('hostAnalytics pure calculations', () => {
  const sampleMonths: HostMonthlyAnalyticsDTO[] = [
    {
      monthKey: '2026-12',
      label: 'December 2026',
      shortLabel: 'Dec',
      occupiedCount: 20,
      emptyDays: 6,
      totalDays: 30,
      cashEarned: 4000,
      weeklyBreakdown: [
        { weekNumber: 1, label: 'Week 1', dateRange: 'Dec 1 – 7', cashEarned: 900, occupiedCount: 4, emptyDays: 2 },
        { weekNumber: 2, label: 'Week 2', dateRange: 'Dec 8 – 14', cashEarned: 1300, occupiedCount: 6, emptyDays: 1 },
        { weekNumber: 3, label: 'Week 3', dateRange: 'Dec 15 – 21', cashEarned: 800, occupiedCount: 5, emptyDays: 2 },
        { weekNumber: 4, label: 'Week 4', dateRange: 'Dec 22 – 31', cashEarned: 1000, occupiedCount: 5, emptyDays: 1 },
      ],
    },
    {
      monthKey: '2026-11',
      label: 'November 2026',
      shortLabel: 'Nov',
      occupiedCount: 15,
      emptyDays: 15,
      totalDays: 30,
      cashEarned: 2500,
      weeklyBreakdown: [],
    },
  ];

  it('computes clamped occupancy percentage accurately', () => {
    expect(computeOccupancyPercent(6, 30)).toBe(80);
    expect(computeOccupancyPercent(30, 30)).toBe(0);
    expect(computeOccupancyPercent(0, 30)).toBe(100);
    expect(computeOccupancyPercent(5, 0)).toBe(0);
  });

  it('summarizes multi-month cash, occupied stays, empty days, and average occupancy', () => {
    const summary = summarizeAnalyticsOverview(sampleMonths);
    expect(summary).toEqual({
      totalCashEarned: 6500,
      totalOccupiedCount: 35,
      totalEmptyDays: 21,
      averageOccupancyPercent: 65,
    });
    expect(summarizeAnalyticsOverview([])).toEqual({
      totalCashEarned: 0,
      totalOccupiedCount: 0,
      totalEmptyDays: 0,
      averageOccupancyPercent: 0,
    });
  });

  it('identifies the peak earning week and computes safe bar ratios', () => {
    expect(getPeakWeek(sampleMonths[0].weeklyBreakdown)?.weekNumber).toBe(2);
    expect(getPeakWeek([])).toBeNull();

    expect(computeBarRatio(1000, 2000)).toBe(0.5);
    expect(computeBarRatio(1, 10000)).toBe(0.08);
    expect(computeBarRatio(0, 1000)).toBe(0);
  });
});

describe('hostService.getHostAnalytics & Zod response validation', () => {
  beforeEach(() => {
    resetDevMockState();
    installDevMockHandler();
  });

  it('returns validated monthly and weekly analytics from devMockHandler', async () => {
    const data = await hostService.getHostAnalytics();
    expect(data.months.length).toBeGreaterThanOrEqual(4);
    expect(data.months[0].weeklyBreakdown.length).toBe(4);
    expect(data.months[0].cashEarned).toBeGreaterThan(0);
  });

  it('rejects malformed or negative analytics payloads at runtime via Zod', () => {
    const malformed = {
      generatedAt: '2026-12-31T00:00:00.000Z',
      months: [
        {
          monthKey: '2026-12',
          label: 'December 2026',
          shortLabel: 'Dec',
          occupiedCount: -5,
          emptyDays: 3,
          totalDays: 31,
          cashEarned: -100,
          weeklyBreakdown: [],
        },
      ],
    };

    expect(() => hostAnalyticsSchema.parse(malformed)).toThrow();
  });
});
