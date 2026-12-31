import { Redirect, Tabs, type Href } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, ROLES } from '@/constants/ConstantsDomain';
import { useAuthStore } from '@/store/auth.store';

const HOMEOWNER_TABS = ROLE_TABS[ROLES.HOMEOWNER];

/**
 * 4-tab navigation shell for the Private Space Owner workspace (`Dashboard`, `Space`, `Log`, `Profile`).
 * Enforces credential isolation: Commercial sessions cannot enter Personal tabs without signing in via Personal Login.
 */
export default function HomeownerTabsLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const termsAccepted = useAuthStore((s) => s.termsAccepted);
  const accountScope = useAuthStore((s) => s.accountScope);

  if (!isAuthenticated || accountScope !== ACCOUNT_SCOPES.PERSONAL) {
    return <Redirect href={'/onboarding/phone' as Href} />;
  }

  if (!termsAccepted) {
    return <Redirect href={'/onboarding/terms' as Href} />;
  }

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home-dashboard" options={{ title: HOMEOWNER_TABS[0].label }} />
      <Tabs.Screen name="space" options={{ title: HOMEOWNER_TABS[1].label }} />
      <Tabs.Screen name="home-log" options={{ title: HOMEOWNER_TABS[2].label }} />
      <Tabs.Screen name="home-profile" options={{ title: HOMEOWNER_TABS[3].label }} />
      <Tabs.Screen name="incoming-requests" options={{ href: null }} />
      <Tabs.Screen name="booking-verify" options={{ href: null }} />
      {/* Hidden tab route so Analytics inherits the Personal-scope guard without adding a 5th tab. */}
      <Tabs.Screen name="analytics" options={{ href: null }} />
    </Tabs>
  );
}
