import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Lock, ShieldCheck } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { COMMERCIAL_PRO_PLAN, ROLE_LANDING_ROUTES } from '@/constants/ConstantsAppConfig';
import { NOTICE_TONES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Colors, Fonts } from '@/constants/ConstantsTheme';
import { useScreenOwnership } from '@/hooks/use-screen-ownership';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

/**
 * Commercial Onboarding Step 3 — Mandatory Subscription Gate.
 *
 * Enforces the strict business rule: Commercial Parking Space Owners MUST hold an active
 * subscription to access any `(commercial)` workspace tabs, with NO bypass or workaround.
 *
 * Dev/Testing Gate: Presents a simple Yes / No question ("Do you have an active commercial
 * subscription?") until full billing authentication and authorization are wired in production.
 * - Yes -> activates subscription via `authService.activateSubscription(...)` and unlocks tabs.
 * - No  -> locks access (`hasCommercialSubscription = false`) and displays a non-bypassable lock notice.
 */
export function SubscriptionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const setCommercialSubscription = useAuthStore((s) => s.setCommercialSubscription);
  const [submitting, setSubmitting] = useState(false);
  const [selectedNo, setSelectedNo] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  /** Handles "Yes, I have a subscription" — activates the commercial plan and unlocks tabs. */
  const handleConfirmSubscription = async () => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    setSelectedNo(false);
    try {
      await authService.activateSubscription(COMMERCIAL_PRO_PLAN.ID);
      if (!isCurrentOperation(opId)) return;
      router.replace(ROLE_LANDING_ROUTES[ROLES.COMMERCIAL] as Href);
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

  /** Handles "No, I do not have a subscription" — keeps commercial workspace strictly locked. */
  const handleDeclineSubscription = () => {
    if (submitting) return;
    setCommercialSubscription(false);
    setSelectedNo(true);
  };

  /** Signs out cleanly and returns to onboarding welcome when the user does not have a subscription. */
  const handleSignOut = async () => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      await authService.logout();
      if (!isCurrentOperation(opId)) return;
      router.replace('/onboarding' as Href);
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
          title={MESSAGES.onboarding.SUBSCRIPTION_TITLE}
          subtitle={MESSAGES.onboarding.SUBSCRIPTION_SUBTITLE}
        />

        <View style={styles.pillRow}>
          <Pill label={MESSAGES.onboarding.COMMERCIAL_STEP_3_OF_3} tone="primary" />
          <Pill label={MESSAGES.onboarding.SUBSCRIPTION_GATE_BADGE} tone="warning" />
        </View>

        {/* Dev & Testing Yes/No Subscription Gate Card */}
        <Card style={styles.gateCard}>
          <Text style={[styles.questionTitle, { color: theme.text }]}>
            {MESSAGES.onboarding.SUBSCRIPTION_QUESTION_TITLE}
          </Text>
          <Text style={[styles.questionSubtitle, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.SUBSCRIPTION_QUESTION_SUBTITLE}
          </Text>

          <View style={styles.choiceButtons}>
            <AppButton
              label={MESSAGES.onboarding.SUBSCRIPTION_YES_CTA}
              tone="primary"
              disabled={submitting}
              loading={submitting && !selectedNo}
              onPress={() => void handleConfirmSubscription()}
            />
            <AppButton
              label={MESSAGES.onboarding.SUBSCRIPTION_NO_CTA}
              tone="secondary"
              disabled={submitting}
              onPress={handleDeclineSubscription}
            />
          </View>
        </Card>

        {/* Strict Lockout Banner shown when the operator selects "No" (zero workaround) */}
        {selectedNo ? (
          <Card
            style={[
              styles.lockedCard,
              {
                backgroundColor: theme.dangerBg,
                borderColor: theme.dangerDark,
              },
            ]}
          >
            <View style={styles.lockedHeader}>
              <Lock size={20} color={theme.dangerDark} />
              <Text style={[styles.lockedTitle, { color: theme.dangerDark }]}>
                {MESSAGES.onboarding.SUBSCRIPTION_LOCKED_TITLE}
              </Text>
            </View>
            <Text style={[styles.lockedBody, { color: theme.text }]}>
              {MESSAGES.onboarding.SUBSCRIPTION_LOCKED_BODY}
            </Text>
            <AppButton
              label={MESSAGES.onboarding.SUBSCRIPTION_SIGN_OUT_CTA}
              tone="danger"
              disabled={submitting}
              onPress={() => void handleSignOut()}
              style={styles.signOutButton}
            />
          </Card>
        ) : null}

        {/* Pro Lot Subscription Tier Overview */}
        <Card style={[styles.planCard, { backgroundColor: theme.darkCard, borderColor: theme.darkCard }]}>
          <View style={styles.planTop}>
            <View>
              <Text style={styles.planName}>{COMMERCIAL_PRO_PLAN.NAME}</Text>
              <Text style={styles.planSub}>{COMMERCIAL_PRO_PLAN.BAY_CAP_TEXT}</Text>
            </View>
            <Pill label={MESSAGES.onboarding.SUBSCRIPTION_SELECTED_BADGE} tone="primary" />
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{COMMERCIAL_PRO_PLAN.MONTHLY_PRICE_TEXT}</Text>
            <Text style={styles.period}>{COMMERCIAL_PRO_PLAN.PERIOD_TEXT}</Text>
          </View>

          <View style={styles.featuresList}>
            {COMMERCIAL_PRO_PLAN.FEATURES.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <Check size={16} color={theme.primary} strokeWidth={2.5} />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.noticeCard}>
          <ShieldCheck size={20} color={theme.successDark} />
          <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.SUBSCRIPTION_DEV_NOTE}
          </Text>
        </Card>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
  },
  gateCard: {
    gap: 10,
  },
  questionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    lineHeight: 26,
  },
  questionSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  choiceButtons: {
    gap: 10,
    marginTop: 6,
  },
  lockedCard: {
    marginTop: 14,
    borderWidth: 1.5,
    gap: 10,
  },
  lockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lockedTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
  },
  lockedBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
  signOutButton: {
    marginTop: 4,
  },
  planCard: {
    marginTop: 16,
    padding: 20,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  planName: {
    color: Colors.light.onDark,
    fontFamily: Fonts.heading,
    fontSize: 20,
  },
  planSub: {
    color: Colors.light.onDarkMuted,
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 20,
  },
  price: {
    color: Colors.light.onDark,
    fontFamily: Fonts.heading,
    fontSize: 32,
  },
  period: {
    color: Colors.light.onDarkMuted,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  featuresList: {
    marginTop: 18,
    gap: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    color: Colors.light.onDark,
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  noticeCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
});
