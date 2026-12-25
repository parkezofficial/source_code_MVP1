import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';

const HOMEOWNER_TABS = ROLE_TABS[ROLES.HOMEOWNER];

/** 4-tab navigation shell for the Homeowner workspace (`Dashboard`, `Space`, `Log`, `Profile`). */
export default function HomeownerTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home-dashboard" options={{ title: HOMEOWNER_TABS[0].label }} />
      <Tabs.Screen name="space" options={{ title: HOMEOWNER_TABS[1].label }} />
      <Tabs.Screen name="home-log" options={{ title: HOMEOWNER_TABS[2].label }} />
      <Tabs.Screen name="home-profile" options={{ title: HOMEOWNER_TABS[3].label }} />
    </Tabs>
  );
}
