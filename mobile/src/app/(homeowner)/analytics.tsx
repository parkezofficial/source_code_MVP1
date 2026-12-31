import { HostAnalyticsScreen } from '@/modules/homeowner/screens/HostAnalyticsScreen';

/**
 * Thin Expo Router wrapper for the Private Space Owner Analytics screen (`/(homeowner)/analytics`).
 * Inherits the Personal-scope auth guard from `(homeowner)/_layout.tsx`.
 */
export default function HostAnalyticsRoute() {
  return <HostAnalyticsScreen />;
}
