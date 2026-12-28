import { Stack } from 'expo-router';

/**
 * Stack layout for both onboarding flows:
 * - Personal (Driver / Private Space Owner): Welcome -> Phone -> OTP -> Terms -> Roles -> Profile Setup
 * - Commercial Partner: Welcome -> Commercial Login -> OTP -> Commercial Terms -> Subscription Gate
 */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
