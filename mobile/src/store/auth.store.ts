import { create } from 'zustand';

import { appStorage, type StoredAuthUser } from '@/services/storage.service';

export type AuthUser = StoredAuthUser;

interface AuthState {
  isAuthenticated: boolean;
  isHydrated: boolean;
  termsAccepted: boolean;
  user: AuthUser | null;
  hydrate: () => Promise<void>;
  signIn: (params: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
    termsAccepted?: boolean;
  }) => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  setTermsAccepted: (accepted: boolean) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  isAuthenticated: false,
  isHydrated: false,
  termsAccepted: appStorage.getTermsAccepted(),
  user: appStorage.getAuthUser(),

  hydrate: async () => {
    const token = await appStorage.getAccessToken();
    const isAuthenticated = Boolean(token);
    if (!isAuthenticated) {
      appStorage.setAuthUser(null);
      set({
        isAuthenticated: false,
        isHydrated: true,
        user: null,
        termsAccepted: appStorage.getTermsAccepted(),
      });
      return;
    }

    set({
      isAuthenticated: true,
      isHydrated: true,
      user: appStorage.getAuthUser(),
      termsAccepted: appStorage.getTermsAccepted(),
    });
  },

  signIn: async ({ user, accessToken, refreshToken, termsAccepted = true }) => {
    await appStorage.setAuthTokens(accessToken, refreshToken);
    appStorage.setActiveRole(user.role);
    appStorage.setAuthUser(user);
    appStorage.setTermsAccepted(termsAccepted);
    set({
      user,
      isAuthenticated: true,
      isHydrated: true,
      termsAccepted,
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

  signOut: async () => {
    await appStorage.clearAuthTokens();
    await appStorage.clearCheckInPin();
    appStorage.setOfflineTicket(null);
    appStorage.setAuthUser(null);
    appStorage.setTermsAccepted(false);
    set({
      user: null,
      isAuthenticated: false,
      termsAccepted: false,
    });
  },
}));
