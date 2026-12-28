import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ShieldAlert } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { COMMERCIAL_ONBOARDING_TERMS } from '@/constants/ConstantsAppConfig';
import { NOTICE_TONES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useScreenOwnership } from '@/hooks/use-screen-ownership';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

/**
 * Commercial Onboarding Step 2: Presents detailed Commercial Parking Partner Terms & Conditions
 * (dedicated quota SLAs, cash-only locked rates, mandatory subscription gate, Gate QR logging,
 * safety compliance, direct phone support, and 24h disputes) before advancing to the Subscription Gate.
 */
export function CommercialTermsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const storedAccepted = useAuthStore((s) => s.termsAccepted);
  const [agreed, setAgreed] = useState(storedAccepted);
  const [submitting, setSubmitting] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  const handleContinue = async () => {
    if (!agreed || submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      await authService.acceptTerms();
      await authService.updateRole(ROLES.COMMERCIAL);
      if (!isCurrentOperation(opId)) return;
      router.push('/onboarding/subscription' as Href);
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
          title={MESSAGES.onboarding.COMMERCIAL_TERMS_TITLE}
          subtitle={MESSAGES.onboarding.COMMERCIAL_TERMS_SUBTITLE}
          showBack
        />

        <View style={styles.pillRow}>
          <Pill label={MESSAGES.onboarding.COMMERCIAL_STEP_2_OF_3} tone="primary" />
          <Pill label={MESSAGES.onboarding.COMMERCIAL_BADGE} tone="blue" />
        </View>

        <View style={styles.termsList}>
          {COMMERCIAL_ONBOARDING_TERMS.map((item) => (
            <Card key={item.number} style={styles.termCard}>
              <View style={[styles.badge, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.badgeText, { color: theme.text }]}>
                  {item.number}
                </Text>
              </View>
              <View style={styles.termContent}>
                <Text style={[styles.termTitle, { color: theme.text }]}>
                  {item.title}
                </Text>
                <Text style={[styles.termCopy, { color: theme.textSecondary }]}>
                  {item.copy}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        <Card style={styles.legalCard}>
          <ShieldAlert size={20} color={theme.warningText} />
          <Text style={[styles.legalText, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_TERMS_LEGAL_NOTE}
          </Text>
        </Card>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed((prev) => !prev)}
          style={({ pressed }) => [
            styles.agreeBox,
            {
              backgroundColor: theme.surface,
              borderColor: agreed ? theme.primary : theme.backgroundElement,
            },
            pressed && styles.pressed,
          ]}
        >
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: agreed ? theme.primary : 'transparent',
                borderColor: agreed ? theme.primary : theme.textSecondary,
              },
            ]}
          >
            {agreed ? <Check size={14} color={theme.onPrimary} strokeWidth={3} /> : null}
          </View>
          <Text style={[styles.agreeText, { color: theme.text }]}>
            {MESSAGES.onboarding.COMMERCIAL_TERMS_AGREE_CHECKBOX}
          </Text>
        </Pressable>

        <AppButton
          label={MESSAGES.onboarding.COMMERCIAL_TERMS_ACCEPT_CTA}
          tone="primary"
          disabled={!agreed || submitting}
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
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  termsList: {
    gap: 12,
  },
  termCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
  termContent: {
    flex: 1,
  },
  termTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  termCopy: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  legalCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  legalText: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 19,
  },
  agreeBox: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeText: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  cta: {
    marginTop: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
