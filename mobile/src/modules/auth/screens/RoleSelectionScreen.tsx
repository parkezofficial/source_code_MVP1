import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Building2, CarFront, Check, Home } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ROLE_NAMES } from '@/constants/parkez';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';
import type { Role } from '@/types/domain';

type SelectableRole = Exclude<Role, 'admin'>;

const ROLE_OPTIONS: {
  role: SelectableRole;
  title: string;
  description: string;
  note: string;
  icon: typeof CarFront;
}[] = [
  {
    role: 'driver',
    title: 'Driver / Rider',
    description:
      'Find & reserve empty driveways, parking spaces, and commercial garage bays across the city.',
    note: 'Free to Join · Pay Cash at Spot',
    icon: CarFront,
  },
  {
    role: 'homeowner',
    title: 'Homeowner',
    description:
      'Turn your empty private driveway or carport into extra income when you are away. 100% direct cash.',
    note: '100% Free Listing · Zero Commission',
    icon: Home,
  },
  {
    role: 'commercial',
    title: 'Commercial Parking Lot Owner',
    description:
      'List commercial multi-bay facilities, monitor quotas, and accept instant parkers via QR.',
    note: 'Subscription Tier Required',
    icon: Building2,
  },
];

export function RoleSelectionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const currentRole = useParkezStore((s) => s.role);
  const setRole = useParkezStore((s) => s.setRole);
  const [selectedRole, setSelectedRole] = useState<SelectableRole>(
    currentRole === 'admin' ? 'driver' : currentRole,
  );

  const handleContinue = () => {
    setRole(selectedRole);
    if (selectedRole === 'commercial') {
      router.push('/onboarding/subscription' as Href);
      return;
    }
    router.replace('/(tabs)/explore');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="How will you use ParkEZ?"
          subtitle="You can switch or add roles anytime from Profile."
          showBack
        />

        <View style={styles.pillRow}>
          <Pill label="STEP 4 OF 4" tone="primary" />
        </View>

        <View style={styles.optionsList}>
          {ROLE_OPTIONS.map(({ role, title, description, note, icon: Icon }) => {
            const isSelected = selectedRole === role;

            return (
              <Pressable
                key={role}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedRole(role)}
                style={({ pressed }) => [
                  styles.optionCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: isSelected ? theme.primary : theme.backgroundElement,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isSelected
                        ? theme.primary
                        : theme.buttonSecondary,
                    },
                  ]}
                >
                  <Icon
                    size={22}
                    color={isSelected ? '#040404' : theme.text}
                  />
                </View>

                <View style={styles.optionBody}>
                  <Text style={[styles.optionTitle, { color: theme.text }]}>
                    {title}
                  </Text>
                  <Text
                    style={[
                      styles.optionDescription,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {description}
                  </Text>
                  <View style={styles.noteWrap}>
                    <Pill label={note} tone="good" />
                  </View>
                </View>

                <View
                  style={[
                    styles.radioCircle,
                    {
                      backgroundColor: isSelected ? theme.primary : 'transparent',
                      borderColor: isSelected
                        ? theme.primary
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {isSelected ? (
                    <Check size={14} color="#040404" strokeWidth={3} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <AppButton
          label={`Continue as ${ROLE_NAMES[selectedRole]}`}
          tone="primary"
          onPress={handleContinue}
          style={styles.cta}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  pillRow: {
    marginTop: 4,
    marginBottom: 16,
  },
  optionsList: {
    gap: 12,
  },
  optionCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBody: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
  },
  optionDescription: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  noteWrap: {
    marginTop: 10,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cta: {
    marginTop: 22,
  },
  pressed: {
    opacity: 0.85,
  },
});
