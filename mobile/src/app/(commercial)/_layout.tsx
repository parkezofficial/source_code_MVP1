import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';

const COMMERCIAL_TABS = ROLE_TABS[ROLES.COMMERCIAL];

/**
 * 4-tab navigation shell for the Commercial Lot Owner workspace.
 * Enforces the product rule: Commercial Lots have NO in-app chat (`Profile & Settings` only).
 */
export default function CommercialTabsLayout() {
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
