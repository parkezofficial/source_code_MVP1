import { useLocalSearchParams } from 'expo-router';

import { PublicProfileScreen } from '@/modules/explore/screens/PublicProfileScreen';
import { HostPublicProfileScreen } from '@/modules/profile/screens/HostPublicProfileScreen';

/**
 * Thin Expo Router wrapper for `/host/[id]`.
 * - Explore (`SpotDetailsScreen`) passes `spotType` and renders the privacy-first `PublicProfileScreen`
 *   (no phone numbers/Call CTA, supports both Home hosts and Commercial lots).
 * - Host self-preview (`/host/me` from `HomeProfileScreen`) renders `HostPublicProfileScreen`.
 */
export default function HostPublicProfileRoute() {
  const { id, spotType } = useLocalSearchParams<{ id?: string; spotType?: string }>();
  if (spotType) {
    return <PublicProfileScreen />;
  }
  return <HostPublicProfileScreen hostId={id ?? 'me'} />;
}
