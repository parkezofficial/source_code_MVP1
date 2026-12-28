import { ACCOUNT_SCOPES, DEFAULT_ROLE, ROLES } from '@/constants/ConstantsDomain';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuthStore, type AuthUser } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';
import type {
  AuthSessionResponse,
  AuthUserDTO,
  SendOtpResponse,
  SubscriptionResponse,
} from '@/types/TypesApi';
import type { AccountScope, Role } from '@/types/TypesDomain';

function toAuthUser(dto: AuthUserDTO): AuthUser {
  return {
    id: dto.id,
    name: dto.name,
    phone: dto.phone,
    email: dto.email,
    verified: dto.verified,
    role: dto.role,
  };
}

async function applySession(
  session: AuthSessionResponse,
  accountScope?: AccountScope,
): Promise<AuthSessionResponse> {
  const user = toAuthUser(session.user);
  const resolvedScope: AccountScope =
    accountScope ??
    (user.role === ROLES.COMMERCIAL ? ACCOUNT_SCOPES.COMMERCIAL : ACCOUNT_SCOPES.PERSONAL);
  const resolvedRole: Role =
    resolvedScope === ACCOUNT_SCOPES.COMMERCIAL
      ? ROLES.COMMERCIAL
      : user.role === ROLES.COMMERCIAL
        ? DEFAULT_ROLE
        : user.role;
  const scopedUser: AuthUser = { ...user, role: resolvedRole };

  await useAuthStore.getState().signIn({
    user: scopedUser,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    termsAccepted: session.user.termsAccepted,
    accountScope: resolvedScope,
  });
  useRoleStore.getState().setRole(resolvedRole);
  return session;
}

export const authService = {
  sendPhoneOtp(phone: string): Promise<SendOtpResponse> {
    return apiClient.post<SendOtpResponse>(
      ENDPOINTS.AUTH.OTP_SEND,
      { phone },
      { requiresAuth: false },
    );
  },

  /** Verifies phone OTP and applies the authenticated session under the specified credential scope. */
  async verifyPhoneOtp(
    params: {
      phone: string;
      otp: string;
      otpRequestId?: string;
    },
    accountScope?: AccountScope,
  ): Promise<AuthSessionResponse> {
    const session = await apiClient.post<AuthSessionResponse>(
      ENDPOINTS.AUTH.OTP_VERIFY,
      params,
      { requiresAuth: false },
    );
    return applySession(session, accountScope);
  },

  async signInWithGoogle(idToken: string): Promise<AuthSessionResponse> {
    const session = await apiClient.post<AuthSessionResponse>(
      ENDPOINTS.AUTH.GOOGLE,
      { idToken },
      { requiresAuth: false },
    );
    return applySession(session);
  },

  async acceptTerms(): Promise<{ termsAccepted: boolean }> {
    const result = await apiClient.post<{ termsAccepted: boolean }>(ENDPOINTS.USERS.TERMS, {
      accepted: true,
    });
    useAuthStore.getState().setTermsAccepted(result.termsAccepted);
    return result;
  },

  async updateRole(role: Role): Promise<{ role: Role }> {
    const result = await apiClient.patch<{ role: Role }>(ENDPOINTS.USERS.ROLE, { role });
    useRoleStore.getState().setRole(result.role);
    const currentUser = useAuthStore.getState().user;
    if (currentUser) {
      useAuthStore.getState().setUser({ ...currentUser, role: result.role });
    }
    return result;
  },

  /** Activates a Commercial Lot subscription tier and unlocks the commercial workspace gate. */
  async activateSubscription(planId: string): Promise<SubscriptionResponse> {
    const response = await apiClient.post<SubscriptionResponse>(ENDPOINTS.USERS.SUBSCRIPTIONS, {
      planId,
    });
    useAuthStore.getState().setCommercialSubscription(response.status === 'active');
    return response;
  },

  async getMe(): Promise<AuthUserDTO> {
    const userDto = await apiClient.get<AuthUserDTO>(ENDPOINTS.USERS.ME);
    useAuthStore.getState().setUser(toAuthUser(userDto));
    useAuthStore.getState().setTermsAccepted(userDto.termsAccepted);
    useRoleStore.getState().setRole(userDto.role);
    return userDto;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post<void>(ENDPOINTS.AUTH.LOGOUT);
    } catch {
      // Local session cleanup must always succeed even if network/token already failed
    } finally {
      await useAuthStore.getState().signOut();
      useRoleStore.getState().reset();
    }
  },
};
