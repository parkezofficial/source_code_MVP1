import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';

/** 4-tab navigation shell for the Homeowner workspace (`Dashboard`, `Space`, `Log`, `Profile`). */
export default function HomeownerTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home-dashboard" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="space" options={{ title: 'My Space' }} />
      <Tabs.Screen name="home-log" options={{ title: 'Log' }} />
      <Tabs.Screen name="home-profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
