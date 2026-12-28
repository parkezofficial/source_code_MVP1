import { Redirect, Tabs, type Href } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, ROLES } from '@/constants/ConstantsDomain';
import { useAuthStore } from '@/store/auth.store';

const COMMERCIAL_TABS = ROLE_TABS[ROLES.COMMERCIAL];

/**
 * 4-tab navigation shell for the Commercial Lot Owner workspace.
 *
 * Enforces three strict product rules at the layout boundary (no bypass possible):
 * 1. Credential Isolation: Sessions authenticated via Personal (Driver / Private Space Owner)
 *    credentials cannot enter `(commercial)` tabs — they are redirected to `/onboarding/commercial-login`.
 * 2. Mandatory Subscription Gate: Unsubscribed commercial accounts are immediately redirected
 *    to `/onboarding/subscription` with zero workaround.
 * 3. No In-App Chat: Commercial Lots expose `Lot Dashboard`, `Lot Setup & Quota`,
 *    `Parking Log`, and `Profile & Settings` only.
 */
export default function CommercialTabsLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const termsAccepted = useAuthStore((s) => s.termsAccepted);
  const hasCommercialSubscription = useAuthStore((s) => s.hasCommercialSubscription);
  const accountScope = useAuthStore((s) => s.accountScope);

  if (!isAuthenticated || accountScope !== ACCOUNT_SCOPES.COMMERCIAL) {
    return <Redirect href={'/onboarding/commercial-login' as Href} />;
  }

  if (!termsAccepted) {
    return <Redirect href={'/onboarding/commercial-terms' as Href} />;
  }

  if (!hasCommercialSubscription) {
    return <Redirect href={'/onboarding/subscription' as Href} />;
  }

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="lot-dashboard" options={{ title: COMMERCIAL_TABS[0].label }} />
      <Tabs.Screen name="setup" options={{ title: COMMERCIAL_TABS[1].label }} />
      <Tabs.Screen name="lot-log" options={{ title: COMMERCIAL_TABS[2].label }} />
      <Tabs.Screen name="lot-profile" options={{ title: COMMERCIAL_TABS[3].label }} />
    </Tabs>
  );
}
