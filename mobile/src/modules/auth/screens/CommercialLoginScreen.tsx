import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2 } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Pill } from '@/components/Pill';
import { NOTICE_TONES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import {
  phoneFormSchema,
  stripNonDigits,
  type PhoneFormValues,
} from '@/constants/ConstantsValidation';
import { useScreenOwnership } from '@/hooks/use-screen-ownership';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { authService } from '@/services/auth.service';
import { useUiStore } from '@/store/ui.store';

/**
 * Dedicated login screen for Commercial Parking Space Owners.
 * Keeps Driver and Private Space Owner login separate on `/onboarding/phone`,
 * while validating the operator's 10-digit business/gate phone and routing
 * through OTP -> Commercial Terms -> mandatory Subscription Gate.
 */
export function CommercialLoginScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const [submitting, setSubmitting] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneFormSchema),
    mode: 'onChange',
    defaultValues: { phone: '' },
  });

  const onSubmit = async ({ phone }: PhoneFormValues) => {
    if (submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      const response = await authService.sendPhoneOtp(phone);
      if (!isCurrentOperation(opId)) return;
      router.push({
        pathname: '/onboarding/otp',
        params: {
          phone,
          otpRequestId: response.otpRequestId,
          resendAvailableAt: response.resendAvailableAt,
          flow: ROLES.COMMERCIAL,
        },
      });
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
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.BACK_CTA}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
                return;
              }
              router.replace('/onboarding' as Href);
            }}
            style={styles.backButton}
          >
            <Text style={[styles.backText, { color: theme.text }]}>
              {MESSAGES.onboarding.BACK_CTA}
            </Text>
          </Pressable>

          <View style={styles.portalHeader}>
            <View style={[styles.iconBadge, { backgroundColor: theme.primary }]}>
              <Building2 size={22} color={theme.onPrimary} />
            </View>
            <Pill label={MESSAGES.onboarding.COMMERCIAL_BADGE} tone="blue" />
          </View>

          <Text style={[styles.step, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_STEP_1_OF_3}
          </Text>

          <Text style={[styles.title, { color: theme.text }]}>
            {MESSAGES.onboarding.COMMERCIAL_LOGIN_TITLE}
          </Text>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_LOGIN_SUBTITLE}
          </Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_LOGIN_PHONE_LABEL}
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                borderColor: theme.backgroundElement,
                backgroundColor: theme.buttonSecondary,
              },
            ]}
          >
            <Text style={[styles.countryCode, { color: theme.text }]}>
              {MESSAGES.onboarding.COUNTRY_CODE_LABEL}
            </Text>

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  accessibilityLabel={MESSAGES.onboarding.COMMERCIAL_LOGIN_PHONE_LABEL}
                  style={[styles.input, { color: theme.text }]}
                  placeholder={MESSAGES.onboarding.PHONE_PLACEHOLDER}
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="number-pad"
                  maxLength={10}
                  onBlur={onBlur}
                  value={value}
                  onChangeText={(raw) => onChange(stripNonDigits(raw, 10))}
                />
              )}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.COMMERCIAL_LOGIN_CTA}
            style={[
              styles.button,
              { backgroundColor: theme.buttonDark },
              (!isValid || submitting) && styles.buttonDisabled,
            ]}
            disabled={!isValid || submitting}
            onPress={() => void handleSubmit(onSubmit)()}
          >
            <Text style={[styles.buttonText, { color: theme.background }]}>
              {MESSAGES.onboarding.COMMERCIAL_LOGIN_CTA}
            </Text>
          </Pressable>

          <Text style={[styles.privacy, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.COMMERCIAL_LOGIN_PRIVACY_NOTE}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.COMMERCIAL_LOGIN_SWITCH_PERSONAL}
            onPress={() => router.replace('/onboarding/phone' as Href)}
            style={styles.switchLink}
          >
            <Text style={[styles.switchLinkText, { color: theme.text }]}>
              {MESSAGES.onboarding.COMMERCIAL_LOGIN_SWITCH_PERSONAL}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  backButton: {
    marginBottom: 20,
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  portalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 12,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 30,
    lineHeight: 36,
  },
  description: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
    marginBottom: 36,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 60,
  },
  countryCode: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 16,
    marginRight: 14,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 16,
  },
  button: {
    height: 58,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
  },
  privacy: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
  },
  switchLink: {
    marginTop: 24,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  switchLinkText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
