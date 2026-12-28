import { Redirect, type Href } from 'expo-router';

import { ROLE_LANDING_ROUTES } from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, DEFAULT_ROLE, ROLES } from '@/constants/ConstantsDomain';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

/**
 * Root entry redirect enforcing strict credential scope isolation and subscription gating:
 * - Unauthenticated users -> `/onboarding`
 * - Commercial sessions (`ACCOUNT_SCOPES.COMMERCIAL`) -> `/onboarding/commercial-terms` -> `/onboarding/subscription` -> `/(commercial)/lot-dashboard`
 * - Personal sessions (`ACCOUNT_SCOPES.PERSONAL`) -> `/onboarding/terms` -> `/(driver)/*` or `/(homeowner)/*` (never `/(commercial)/*`)
 */
export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const termsAccepted = useAuthStore((s) => s.termsAccepted);
  const hasCommercialSubscription = useAuthStore((s) => s.hasCommercialSubscription);
  const accountScope = useAuthStore((s) => s.accountScope);
  const activeRole = useRoleStore((s) => s.activeRole);

  if (!isAuthenticated) {
    return <Redirect href="/onboarding" />;
  }

  if (accountScope === ACCOUNT_SCOPES.COMMERCIAL) {
    if (!termsAccepted) {
      return <Redirect href={'/onboarding/commercial-terms' as Href} />;
    }
    if (!hasCommercialSubscription) {
      return <Redirect href={'/onboarding/subscription' as Href} />;
    }
    return <Redirect href={ROLE_LANDING_ROUTES[ROLES.COMMERCIAL] as Href} />;
  }

  if (!termsAccepted) {
    return <Redirect href={'/onboarding/terms' as Href} />;
  }

  const safePersonalRole = activeRole === ROLES.COMMERCIAL ? DEFAULT_ROLE : activeRole;
  return <Redirect href={ROLE_LANDING_ROUTES[safePersonalRole] as Href} />;
}
