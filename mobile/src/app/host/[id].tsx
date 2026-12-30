import { useLocalSearchParams } from 'expo-router';

import { HostPublicProfileScreen } from '@/modules/profile/screens/HostPublicProfileScreen';

/** Thin Expo Router wrapper for the Private Space Owner Public Profile (`C6`). */
export default function HostPublicProfileRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <HostPublicProfileScreen hostId={id ?? 'me'} />;
}
