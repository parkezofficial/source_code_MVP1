import { Redirect, Tabs, type Href } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, ROLES } from '@/constants/ConstantsDomain';
import { useAuthStore } from '@/store/auth.store';

const DRIVER_TABS = ROLE_TABS[ROLES.DRIVER];

/**
 * 4-tab navigation shell for the Driver / Rider workspace (`Explore`, `Bookings`, `Vehicles`, `Profile`).
 * Enforces credential isolation: Commercial sessions cannot enter Personal tabs without signing in via Personal Login.
 */
export default function DriverTabsLayout() {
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
      <Tabs.Screen name="explore" options={{ title: DRIVER_TABS[0].label }} />
      <Tabs.Screen name="bookings" options={{ title: DRIVER_TABS[1].label }} />
      <Tabs.Screen name="vehicles" options={{ title: DRIVER_TABS[2].label }} />
      <Tabs.Screen name="profile" options={{ title: DRIVER_TABS[3].label }} />
    </Tabs>
  );
}
