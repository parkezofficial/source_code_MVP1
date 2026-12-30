import {
  CANCELLATION_RELIABILITY,
  CARD_BRANDS,
  GOV_ID_DOC_TYPES,
  PAYMENT_METHOD_TYPES,
  RATING_DIRECTIONS,
  RATING_TABS,
  REFERRAL_STATUS,
  REVIEW_SORT_OPTIONS,
  THEME_PREFERENCES,
  VERIFICATION_STATUS,
} from '@/constants/ConstantsDomain';
import {
  calculateTotalReferralEarnings,
  detectCardBrand,
  filterAndSortUserRatings,
  formatCardNumberInput,
  formatExpiryInput,
  getReliabilityBadgeInfo,
  getVerificationStatusInfo,
  isValidCardInput,
  isValidUpiId,
  shouldShowRatingComment,
} from '@/modules/profile/profileHelpers';
import {
  installDevMockHandler,
  resetDevMockState,
} from '@/services/__mocks__/devMockHandler';
import { hostService } from '@/services/host.service';
import { spotsService } from '@/services/spots.service';
import { appStorage } from '@/services/storage.service';
import { verificationsService } from '@/services/verifications.service';
import { useAppStore } from '@/store/app.store';
import { useUiStore } from '@/store/ui.store';
import type { UserRatingItem } from '@/types/TypesDomain';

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

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string | number | boolean>();
  return {
    createMMKV: jest.fn(() => ({
      getString: (key: string) => {
        const value = store.get(key);
        return typeof value === 'string' ? value : undefined;
      },
      getNumber: (key: string) => {
        const value = store.get(key);
        return typeof value === 'number' ? value : undefined;
      },
      getBoolean: (key: string) => {
        const value = store.get(key);
        return typeof value === 'boolean' ? value : undefined;
      },
      set: (key: string, value: string | number | boolean) => {
        store.set(key, value);
      },
      remove: (key: string) => store.delete(key),
      clearAll: () => store.clear(),
    })),
  };
});

describe('profileHelpers', () => {
  it('formats card numbers into 4-digit groups capped at 16 digits', () => {
    expect(formatCardNumberInput('453219008821441099')).toBe('4532 1900 8821 4410');
    expect(formatCardNumberInput('4532-19ab')).toBe('4532 19');
  });

  it('formats expiry dates as MM/YY', () => {
    expect(formatExpiryInput('0928')).toBe('09/28');
    expect(formatExpiryInput('12')).toBe('12');
  });

  it('detects Visa, Mastercard, Amex, and RuPay brands', () => {
    expect(detectCardBrand('4532 1900 8821 4410')).toBe(CARD_BRANDS.VISA);
    expect(detectCardBrand('5123 4567 8901 2345')).toBe(CARD_BRANDS.MASTERCARD);
    expect(detectCardBrand('3712 3456 7890 1234')).toBe(CARD_BRANDS.AMEX);
    expect(detectCardBrand('6070 1234 5678 9012')).toBe(CARD_BRANDS.RUPAY);
  });

  it('validates card inputs and UPI IDs accurately', () => {
    expect(
      isValidCardInput({
        cardNumber: '4532 1900 8821 4410',
        holderName: 'Sudhanshu',
        expiry: '08/29',
      }),
    ).toBe(true);
    expect(
      isValidCardInput({
        cardNumber: '4532 1900',
        holderName: 'Sudhanshu',
        expiry: '08/29',
      }),
    ).toBe(false);
    expect(
      isValidCardInput({
        cardNumber: '4532 1900 8821 4410',
        holderName: 'Sudhanshu',
        expiry: '13/29',
      }),
    ).toBe(false);

    expect(isValidUpiId('sudhanshu@okhdfcbank')).toBe(true);
    expect(isValidUpiId('invalid-upi')).toBe(false);
  });

  it('sums only completed referral rewards', () => {
    const total = calculateTotalReferralEarnings([
      {
        id: 'r1',
        inviteeName: 'Aarav',
        status: REFERRAL_STATUS.COMPLETED,
        rewardAmount: 50,
        date: 'Dec 18',
      },
      {
        id: 'r2',
        inviteeName: 'Rohan',
        status: REFERRAL_STATUS.PENDING,
        rewardAmount: 50,
        date: 'Dec 20',
      },
    ]);
    expect(total).toBe(50);
  });
});

describe('profile & settings store actions', () => {
  it('persists theme preference and notification toggles in ui.store', () => {
    useUiStore.getState().setThemePreference(THEME_PREFERENCES.DARK);
    expect(useUiStore.getState().themePreference).toBe(THEME_PREFERENCES.DARK);
    expect(appStorage.getThemePreference()).toBe(THEME_PREFERENCES.DARK);

    useUiStore.getState().updateNotificationPref('promotions', true);
    expect(useUiStore.getState().notificationPrefs.promotions).toBe(true);
    expect(appStorage.getNotificationPrefs().promotions).toBe(true);

    // Reset back to system default after test
    useUiStore.getState().setThemePreference(THEME_PREFERENCES.SYSTEM);
  });

  it('adds, sets default, and removes payment methods in app.store', () => {
    const initialCount = useAppStore.getState().paymentMethods.length;
    useAppStore.getState().addPaymentMethod({
      type: PAYMENT_METHOD_TYPES.UPI,
      label: 'UPI ID',
      subtitle: 'testuser@ybl',
      upiId: 'testuser@ybl',
    });

    const afterAdd = useAppStore.getState().paymentMethods;
    expect(afterAdd.length).toBe(initialCount + 1);
    const added = afterAdd[afterAdd.length - 1];

    useAppStore.getState().setDefaultPaymentMethod(added.id);
    expect(useAppStore.getState().paymentMethods.find((m) => m.id === added.id)?.isDefault).toBe(
      true,
    );

    useAppStore.getState().removePaymentMethod(added.id);
    expect(useAppStore.getState().paymentMethods.length).toBe(initialCount);
    expect(useAppStore.getState().paymentMethods.some((m) => m.isDefault)).toBe(true);
  });
});

describe('private space owner profile helpers & services', () => {
  beforeEach(() => {
    resetDevMockState();
    installDevMockHandler();
  });

  it('maps cancellation reliability tiers and verification statuses accurately', () => {
    expect(getReliabilityBadgeInfo(CANCELLATION_RELIABILITY.RARELY).tone).toBe('good');
    expect(getReliabilityBadgeInfo(CANCELLATION_RELIABILITY.SOMETIMES).tone).toBe('warning');
    expect(getReliabilityBadgeInfo(CANCELLATION_RELIABILITY.FREQUENTLY).tone).toBe('danger');

    expect(
      getVerificationStatusInfo({ verified: true }).status,
    ).toBe(VERIFICATION_STATUS.VERIFIED);
    expect(
      getVerificationStatusInfo({
        verified: false,
        verificationStatus: VERIFICATION_STATUS.PENDING,
      }).status,
    ).toBe(VERIFICATION_STATUS.PENDING);
    expect(
      getVerificationStatusInfo({ verified: false }).status,
    ).toBe(VERIFICATION_STATUS.UNVERIFIED);
  });

  it('enforces the owner rating-only rule and filters/sorts Taken vs Given ratings', () => {
    expect(shouldShowRatingComment(RATING_DIRECTIONS.HOST, 'Should be hidden')).toBe(false);
    expect(shouldShowRatingComment(RATING_DIRECTIONS.DRIVER, 'Great driver')).toBe(true);
    expect(shouldShowRatingComment(RATING_DIRECTIONS.SPOT, '   ')).toBe(false);

    const sample: UserRatingItem[] = [
      {
        id: '1',
        reviewerName: 'A',
        spotName: 'S1',
        rating: 4,
        tags: [],
        date: 'Dec 20',
        targetType: RATING_DIRECTIONS.HOST,
        flow: RATING_TABS.TAKEN,
      },
      {
        id: '2',
        reviewerName: 'B',
        spotName: 'S1',
        rating: 5,
        tags: [],
        date: 'Dec 22',
        targetType: RATING_DIRECTIONS.HOST,
        flow: RATING_TABS.TAKEN,
      },
      {
        id: '3',
        reviewerName: 'C',
        spotName: 'S1',
        rating: 5,
        tags: [],
        comment: 'Neat parking',
        date: 'Dec 21',
        targetType: RATING_DIRECTIONS.DRIVER,
        flow: RATING_TABS.GIVEN,
      },
    ];

    const highestTaken = filterAndSortUserRatings(
      sample,
      RATING_TABS.TAKEN,
      REVIEW_SORT_OPTIONS.HIGHEST,
    );
    expect(highestTaken.map((r) => r.id)).toEqual(['2', '1']);

    const lowestTaken = filterAndSortUserRatings(
      sample,
      RATING_TABS.TAKEN,
      REVIEW_SORT_OPTIONS.LOWEST,
    );
    expect(lowestTaken.map((r) => r.id)).toEqual(['1', '2']);

    const given = filterAndSortUserRatings(
      sample,
      RATING_TABS.GIVEN,
      REVIEW_SORT_OPTIONS.RECENT,
    );
    expect(given.map((r) => r.id)).toEqual(['3']);
  });

  it('serves host public profile, sortable reviews, and Gov ID submission via devMockHandler', async () => {
    const publicProfile = await hostService.getHostPublicProfile('me');
    expect(publicProfile.verified).toBe(true);
    expect(publicProfile.phone).toBeTruthy();
    expect(publicProfile.badges.length).toBeGreaterThan(0);

    const hostReviews = await spotsService.getSpotReviews({
      hostId: 'me',
      targetType: RATING_DIRECTIONS.HOST,
      sort: REVIEW_SORT_OPTIONS.HIGHEST,
    });
    expect(hostReviews.items.length).toBeGreaterThan(0);
    expect(hostReviews.items.every((r) => r.targetType === RATING_DIRECTIONS.HOST)).toBe(true);
    expect(hostReviews.items.every((r) => r.comment === undefined)).toBe(true);

    const verification = await verificationsService.submitGovId({
      docType: GOV_ID_DOC_TYPES.AADHAAR,
      frontPhotoUrl: 'https://cdn.pullover.local/front.jpg',
      backPhotoUrl: 'https://cdn.pullover.local/back.jpg',
      selfiePhotoUrl: 'https://cdn.pullover.local/selfie.jpg',
    });
    expect(verification.status).toBe(VERIFICATION_STATUS.PENDING);
  });
});
