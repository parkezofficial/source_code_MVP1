import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';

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
      <Tabs.Screen name="lot-dashboard" options={{ title: 'Lot' }} />
      <Tabs.Screen name="setup" options={{ title: 'Setup' }} />
      <Tabs.Screen name="lot-log" options={{ title: 'Log' }} />
      <Tabs.Screen name="lot-profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
