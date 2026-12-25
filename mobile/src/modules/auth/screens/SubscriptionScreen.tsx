import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ShieldCheck } from 'lucide-react-native';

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
import { useUiStore } from '@/store/ui.store';

/** Onboarding Step 5 (Commercial Lot): Activates the `Pro Lot` subscription plan before entering the lot workspace. */
export function SubscriptionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const [submitting, setSubmitting] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  const handleContinue = async () => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={MESSAGES.onboarding.SUBSCRIPTION_TITLE}
          subtitle={MESSAGES.onboarding.SUBSCRIPTION_SUBTITLE}
          showBack
        />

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
            {MESSAGES.onboarding.SUBSCRIPTION_PREVIEW_NOTICE}
          </Text>
        </Card>

        <AppButton
          label={MESSAGES.onboarding.SUBSCRIPTION_CONTINUE_CTA(COMMERCIAL_PRO_PLAN.NAME)}
          tone="primary"
          disabled={submitting}
          loading={submitting}
          onPress={() => void handleContinue()}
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
  cta: {
    marginTop: 22,
  },
});
