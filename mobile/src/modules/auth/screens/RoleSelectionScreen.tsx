import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CarFront, Check, Home } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ROLE_NAMES } from '@/constants/ConstantsAppConfig';
import { DEFAULT_ROLE, NOTICE_TONES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useScreenOwnership } from '@/hooks/use-screen-ownership';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { authService } from '@/services/auth.service';
import { useRoleStore } from '@/store/role.store';
import { useUiStore } from '@/store/ui.store';

type PersonalRole = typeof ROLES.DRIVER | typeof ROLES.HOMEOWNER;

/**
 * Only Personal credential roles (`Driver / Rider` and `Private Space Owner`) are selectable here.
 * Commercial Parking Space Owners authenticate through their dedicated `/onboarding/commercial-login` portal.
 */
const ROLE_OPTIONS: {
  role: PersonalRole;
  title: string;
  description: string;
  note: string;
  icon: typeof CarFront;
}[] = [
    {
      role: ROLES.DRIVER,
      title: ROLE_NAMES[ROLES.DRIVER],
      description: MESSAGES.onboarding.ROLE_DRIVER_DESC,
      note: MESSAGES.onboarding.ROLE_DRIVER_NOTE,
      icon: CarFront,
    },
    {
      role: ROLES.HOMEOWNER,
      title: ROLE_NAMES[ROLES.HOMEOWNER],
      description: MESSAGES.onboarding.ROLE_HOMEOWNER_DESC,
      note: MESSAGES.onboarding.ROLE_HOMEOWNER_NOTE,
      icon: Home,
    },
  ];

/**
 * Onboarding Step 4 (Personal flow): Lets Driver / Private Space Owner accounts pick their starting role.
 * Switching to Commercial Lot Owner logs out of the personal session and redirects to Commercial Partner Login.
 */
export function RoleSelectionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const currentRole = useRoleStore((s) => s.activeRole);
  const [selectedRole, setSelectedRole] = useState<PersonalRole>(
    currentRole === ROLES.HOMEOWNER ? ROLES.HOMEOWNER : DEFAULT_ROLE,
  );
  const [submitting, setSubmitting] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  const handleContinue = async () => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      await authService.updateRole(selectedRole);
      if (!isCurrentOperation(opId)) return;
      router.push('/onboarding/profile-setup' as Href);
    } catch (error) {
      if (!isCurrentOperation(opId)) return;
      const message =
        error instanceof AppApiError ? error.userMessage : MESSAGES.network.GENERIC_ERROR;
      showNotice(message, NOTICE_TONES.ERROR);
    } finally {
      if (isCurrentOperation(opId)) {
        setSubmitting(false);
      }
    }
  };

  /** Signs out of the personal session and opens the dedicated Commercial Partner Login screen. */
  const handleSwitchToCommercialLogin = async () => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      await authService.logout();
      if (!isCurrentOperation(opId)) return;
      router.replace('/onboarding/commercial-login' as Href);
    } finally {
      if (isCurrentOperation(opId)) {
        setSubmitting(false);
      }
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={MESSAGES.onboarding.ROLE_SCREEN_TITLE}
          subtitle={MESSAGES.onboarding.ROLE_SCREEN_SUBTITLE}
          showBack
        />

        <View style={styles.pillRow}>
          <Pill label={MESSAGES.onboarding.STEP_4_OF_4} tone="primary" />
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
                    color={isSelected ? theme.onPrimary : theme.text}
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
                    <Check size={14} color={theme.onPrimary} strokeWidth={3} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <AppButton
          label={MESSAGES.onboarding.ROLE_CONTINUE_CTA(ROLE_NAMES[selectedRole])}
          tone="primary"
          disabled={submitting}
          loading={submitting}
          onPress={() => void handleContinue()}
          style={styles.cta}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={MESSAGES.navigation.SWITCH_TO_COMMERCIAL_LOGIN_CTA}
          disabled={submitting}
          onPress={() => void handleSwitchToCommercialLogin()}
          style={styles.commercialSwitchLink}
        >
          <Text style={[styles.commercialSwitchText, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_PORTAL_PROMPT}{' '}
            <Text style={[styles.commercialSwitchCta, { color: theme.text }]}>
              {MESSAGES.navigation.SWITCH_TO_COMMERCIAL_LOGIN_CTA}
            </Text>
          </Text>
        </Pressable>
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
  commercialSwitchLink: {
    marginTop: 16,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  commercialSwitchText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  commercialSwitchCta: {
    fontFamily: Fonts.bodyBold,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.85,
  },
});
