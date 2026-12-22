import { Stack } from 'expo-router';

/** Stack layout for the linear onboarding flow (Welcome → Phone → OTP → Terms → Roles → Subscription). */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
