import { Redirect, type Href } from 'expo-router';

import { ROLE_LANDING_ROUTES } from '@/constants/ConstantsAppConfig';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

/**
 * Root entry redirect: sends unauthenticated users to onboarding,
 * or authenticated users directly into their active role's 4-tab workspace.
 */
export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const termsAccepted = useAuthStore((s) => s.termsAccepted);
  const activeRole = useRoleStore((s) => s.activeRole);

  if (!isAuthenticated) {
    return <Redirect href="/onboarding" />;
  }

  if (!termsAccepted) {
    return <Redirect href="/onboarding/terms" />;
  }

  return <Redirect href={ROLE_LANDING_ROUTES[activeRole] as Href} />;
}
