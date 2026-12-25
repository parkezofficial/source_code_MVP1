import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';

const DRIVER_TABS = ROLE_TABS[ROLES.DRIVER];

/** 4-tab navigation shell for the Driver / Rider workspace (`Explore`, `Bookings`, `Vehicles`, `Profile`). */
export default function DriverTabsLayout() {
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
