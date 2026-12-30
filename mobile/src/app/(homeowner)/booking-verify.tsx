import { useLocalSearchParams } from 'expo-router';

import { HostBookingVerifyScreen } from '@/modules/homeowner/screens/HostBookingVerifyScreen';

/** Thin Expo Router wrapper for the Private Space Owner Booking Verification screen (`C4`). */
export default function HostBookingVerifyRoute() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  return <HostBookingVerifyScreen bookingId={bookingId ?? ''} />;
}
