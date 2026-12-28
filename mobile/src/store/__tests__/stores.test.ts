import {
  ACCOUNT_SCOPES,
  DEFAULT_ROLE,
  FILTER_DEFAULTS,
  NOTICE_TONES,
  PARKING_TYPES,
  PRICING_DURATIONS,
  ROLES,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { AMENITY_KEYS } from '@/constants/ConstantsAppConfig';
import { appStorage, kvStorage } from '@/services/storage.service';
import { useAuthStore } from '@/store/auth.store';
import { useExploreFilterStore } from '@/store/exploreFilter.store';
import { useRoleStore } from '@/store/role.store';
import { useUiStore } from '@/store/ui.store';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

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

describe('Zustand client stores', () => {
  beforeEach(async () => {
    kvStorage.clearAll();
    useRoleStore.getState().reset();
    useExploreFilterStore.getState().resetFilters();
    useUiStore.getState().clearNotice();
    useUiStore.getState().setOffline(false);
    useUiStore.getState().setServerClockOffset(0);
    await useAuthStore.getState().signOut();
  });

  it('switches roles and persists activeRole and selectedVehicleId', () => {
    expect(useRoleStore.getState().activeRole).toBe(DEFAULT_ROLE);

    useRoleStore.getState().setRole(ROLES.COMMERCIAL);
    expect(useRoleStore.getState().activeRole).toBe(ROLES.COMMERCIAL);
    expect(appStorage.getActiveRole()).toBe(ROLES.COMMERCIAL);

    useRoleStore.getState().setSelectedVehicleId('bmw-330i');
    expect(useRoleStore.getState().selectedVehicleId).toBe('bmw-330i');
    expect(appStorage.getSelectedVehicleId()).toBe('bmw-330i');

    useRoleStore.getState().reset();
    expect(useRoleStore.getState().activeRole).toBe(DEFAULT_ROLE);
    expect(useRoleStore.getState().selectedVehicleId).toBeNull();
  });

  it('updates and resets explore filters cleanly', () => {
    const store = useExploreFilterStore.getState();
    store.setVehicleType(VEHICLE_TYPES.BIKE);
    store.setArea('Indiranagar');
    store.setParkingType(PARKING_TYPES.COMMERCIAL);
    store.setEmptyNow(true);
    store.setRadiusKm(2);
    store.setDurationFilter(PRICING_DURATIONS.DAY);
    store.setSearchQuery('metro');
    store.toggleAmenity(AMENITY_KEYS.EV_FAST_CHARGING);
    store.toggleAmenity(AMENITY_KEYS.CCTV);
    store.toggleAmenity(AMENITY_KEYS.CCTV);

    const updated = useExploreFilterStore.getState();
    expect(updated.vehicleType).toBe(VEHICLE_TYPES.BIKE);
    expect(updated.area).toBe('Indiranagar');
    expect(updated.parkingType).toBe(PARKING_TYPES.COMMERCIAL);
    expect(updated.emptyNow).toBe(true);
    expect(updated.radiusKm).toBe(2);
    expect(updated.durationFilter).toBe(PRICING_DURATIONS.DAY);
    expect(updated.searchQuery).toBe('metro');
    expect(updated.amenities).toEqual([AMENITY_KEYS.EV_FAST_CHARGING]);

    updated.resetFilters();
    const reset = useExploreFilterStore.getState();
    expect(reset.vehicleType).toBe(FILTER_DEFAULTS.VEHICLE_TYPE);
    expect(reset.area).toBe(FILTER_DEFAULTS.AREA_ALL);
    expect(reset.parkingType).toBe(FILTER_DEFAULTS.PARKING_TYPE);
    expect(reset.emptyNow).toBe(FILTER_DEFAULTS.EMPTY_NOW);
    expect(reset.amenities).toEqual([]);
    expect(reset.durationFilter).toBe(FILTER_DEFAULTS.DURATION);
    expect(reset.searchQuery).toBe(FILTER_DEFAULTS.SEARCH_QUERY);
  });

  it('manages UI notices, offline state, and persisted serverClockOffset', () => {
    useUiStore.getState().showNotice('Spot occupied', NOTICE_TONES.WARNING);
    expect(useUiStore.getState().notice).toEqual({
      message: 'Spot occupied',
      tone: NOTICE_TONES.WARNING,
    });

    useUiStore.getState().clearNotice();
    expect(useUiStore.getState().notice).toBeNull();

    useUiStore.getState().setOffline(true);
    expect(useUiStore.getState().isOffline).toBe(true);

    useUiStore.getState().setServerClockOffset(1250);
    expect(useUiStore.getState().serverClockOffset).toBe(1250);
    expect(appStorage.getServerClockOffset()).toBe(1250);
  });

  it('hydrates persisted user and termsAccepted when token exists, and clears on sign out', async () => {
    await useAuthStore.getState().signIn({
      user: {
        id: 'user-1',
        name: 'Aditya P.',
        phone: '+91 98450 00001',
        verified: true,
        role: ROLES.HOMEOWNER,
      },
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.role).toBe(ROLES.HOMEOWNER);
    expect(appStorage.getActiveRole()).toBe(ROLES.HOMEOWNER);
    expect(await appStorage.getAccessToken()).toBe('access-123');

    // Simulate cold start in-memory reset before hydrate()
    useAuthStore.setState({ isAuthenticated: false, isHydrated: false, user: null, termsAccepted: false });
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.id).toBe('user-1');
    expect(useAuthStore.getState().termsAccepted).toBe(true);

    // Offline ticket stays free of PIN; PIN lives in SecureStore
    await appStorage.setCheckInPin('4821');
    appStorage.setOfflineTicket({
      bookingId: 'bk-101',
      spotId: 'greenwood-driveway',
      spotName: 'Greenwood Villa',
      qrPayload: 'signed-qr',
      cachedAt: '2026-12-20T12:00:00Z',
    });
    expect(await appStorage.getCheckInPin()).toBe('4821');
    expect('pin' in (appStorage.getOfflineTicket() ?? {})).toBe(false);

    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().termsAccepted).toBe(false);
    expect(await appStorage.getAccessToken()).toBeNull();
    expect(await appStorage.getCheckInPin()).toBeNull();

    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().hasCommercialSubscription).toBe(false);
  });

  it('persists commercial subscription gate state across hydrate and clears it on sign out', async () => {
    await useAuthStore.getState().signIn({
      user: {
        id: 'commercial-1',
        name: 'Metro Park',
        phone: '+91 98450 99999',
        verified: true,
        role: ROLES.COMMERCIAL,
      },
      accessToken: 'comm-access',
      refreshToken: 'comm-refresh',
      hasCommercialSubscription: false,
    });

    expect(useAuthStore.getState().hasCommercialSubscription).toBe(false);
    expect(appStorage.getCommercialSubscription()).toBe(false);
    expect(useAuthStore.getState().accountScope).toBe(ACCOUNT_SCOPES.COMMERCIAL);
    expect(appStorage.getAccountScope()).toBe(ACCOUNT_SCOPES.COMMERCIAL);

    useAuthStore.getState().setCommercialSubscription(true);
    expect(useAuthStore.getState().hasCommercialSubscription).toBe(true);
    expect(appStorage.getCommercialSubscription()).toBe(true);

    // Cold-start simulation: hydrate restores active commercial subscription and scope
    useAuthStore.setState({
      isAuthenticated: false,
      isHydrated: false,
      hasCommercialSubscription: false,
      accountScope: ACCOUNT_SCOPES.PERSONAL,
    });
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().hasCommercialSubscription).toBe(true);
    expect(useAuthStore.getState().accountScope).toBe(ACCOUNT_SCOPES.COMMERCIAL);

    // Sign out must always revoke commercial subscription gate state and reset scope
    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().hasCommercialSubscription).toBe(false);
    expect(appStorage.getCommercialSubscription()).toBe(false);
    expect(useAuthStore.getState().accountScope).toBe(ACCOUNT_SCOPES.PERSONAL);
    expect(appStorage.getAccountScope()).toBe(ACCOUNT_SCOPES.PERSONAL);
  });

  it('clears orphaned SecureStore tokens on hydrate when persisted user metadata is missing (Expo Go reload)', async () => {
    await appStorage.setAuthTokens('stale-access', 'stale-refresh');
    appStorage.setAuthUser(null);

    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().termsAccepted).toBe(false);
    expect(await appStorage.getAccessToken()).toBeNull();
  });
});
