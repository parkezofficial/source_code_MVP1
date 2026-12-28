import { create } from 'zustand';

import {
  ACCOUNT_SCOPES,
  DEFAULT_ACCOUNT_SCOPE,
  ROLES,
} from '@/constants/ConstantsDomain';
import { appStorage, type StoredAuthUser } from '@/services/storage.service';
import type { AccountScope } from '@/types/TypesDomain';

export type AuthUser = StoredAuthUser;

interface AuthState {
  isAuthenticated: boolean;
  isHydrated: boolean;
  termsAccepted: boolean;
  /** Whether the authenticated account holds an active Commercial Lot subscription (gates all `(commercial)` tabs). */
  hasCommercialSubscription: boolean;
  /** Credential portal scope (`personal` vs `commercial`) isolating Commercial creds from Driver/Private Owner creds. */
  accountScope: AccountScope;
  user: AuthUser | null;
  hydrate: () => Promise<void>;
  signIn: (params: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
    termsAccepted?: boolean;
    hasCommercialSubscription?: boolean;
    accountScope?: AccountScope;
  }) => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  setTermsAccepted: (accepted: boolean) => void;
  setCommercialSubscription: (active: boolean) => void;
  setAccountScope: (scope: AccountScope) => void;
  signOut: () => Promise<void>;
}

/**
 * Zustand store managing authentication session, terms acceptance, credential portal scope,
 * and commercial subscription gate status.
 * Tokens live in SecureStore while non-secret flags hydrate synchronously from MMKV via `appStorage`.
 */
export const useAuthStore = create<AuthState>()((set) => ({
  isAuthenticated: false,
  isHydrated: false,
  termsAccepted: appStorage.getTermsAccepted(),
  hasCommercialSubscription: appStorage.getCommercialSubscription(),
  accountScope: appStorage.getAccountScope(),
  user: appStorage.getAuthUser(),

  hydrate: async () => {
    const token = await appStorage.getAccessToken();
    const storedUser = appStorage.getAuthUser();
    // Require both an auth token and persisted user metadata; on Expo Go (in-memory KV) or
    // after partial storage wipes, clear orphaned SecureStore tokens so launch starts cleanly at Welcome.
    if (!token || !storedUser) {
      if (token) {
        await appStorage.clearAuthTokens();
      }
      appStorage.setAuthUser(null);
      appStorage.setTermsAccepted(false);
      appStorage.setCommercialSubscription(false);
      appStorage.setAccountScope(DEFAULT_ACCOUNT_SCOPE);
      set({
        isAuthenticated: false,
        isHydrated: true,
        user: null,
        termsAccepted: false,
        hasCommercialSubscription: false,
        accountScope: DEFAULT_ACCOUNT_SCOPE,
      });
      return;
    }

    set({
      isAuthenticated: true,
      isHydrated: true,
      user: storedUser,
      termsAccepted: appStorage.getTermsAccepted(),
      hasCommercialSubscription: appStorage.getCommercialSubscription(),
      accountScope: appStorage.getAccountScope(),
    });
  },

  signIn: async ({
    user,
    accessToken,
    refreshToken,
    termsAccepted = true,
    hasCommercialSubscription,
    accountScope,
  }) => {
    await appStorage.setAuthTokens(accessToken, refreshToken);
    appStorage.setActiveRole(user.role);
    appStorage.setAuthUser(user);
    appStorage.setTermsAccepted(termsAccepted);
    const nextSubscription =
      hasCommercialSubscription ?? appStorage.getCommercialSubscription();
    appStorage.setCommercialSubscription(nextSubscription);
    const nextScope: AccountScope =
      accountScope ??
      (user.role === ROLES.COMMERCIAL ? ACCOUNT_SCOPES.COMMERCIAL : ACCOUNT_SCOPES.PERSONAL);
    appStorage.setAccountScope(nextScope);
    set({
      user,
      isAuthenticated: true,
      isHydrated: true,
      termsAccepted,
      hasCommercialSubscription: nextSubscription,
      accountScope: nextScope,
    });
  },

  setUser: (user) => {
    appStorage.setAuthUser(user);
    set({ user });
  },

  setTermsAccepted: (accepted) => {
    appStorage.setTermsAccepted(accepted);
    set({ termsAccepted: accepted });
  },

  setCommercialSubscription: (active) => {
    appStorage.setCommercialSubscription(active);
    set({ hasCommercialSubscription: active });
  },

  setAccountScope: (scope) => {
    appStorage.setAccountScope(scope);
    set({ accountScope: scope });
  },

  signOut: async () => {
    await appStorage.clearAuthTokens();
    await appStorage.clearCheckInPin();
    appStorage.setOfflineTicket(null);
    appStorage.setAuthUser(null);
    appStorage.setTermsAccepted(false);
    appStorage.setCommercialSubscription(false);
    appStorage.setAccountScope(DEFAULT_ACCOUNT_SCOPE);
    set({
      user: null,
      isAuthenticated: false,
      termsAccepted: false,
      hasCommercialSubscription: false,
      accountScope: DEFAULT_ACCOUNT_SCOPE,
    });
  },
}));
