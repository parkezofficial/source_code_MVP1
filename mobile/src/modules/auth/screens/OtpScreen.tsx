import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  Alert,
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

import { ACCOUNT_SCOPES, NOTICE_TONES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { stripNonDigits, VALIDATION_RULES } from '@/constants/ConstantsValidation';
import { useScreenOwnership } from '@/hooks/use-screen-ownership';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { isMockApiEnabled } from '@/services/api/client';
import { authService } from '@/services/auth.service';
import { useUiStore } from '@/store/ui.store';

/** Computes remaining resend cooldown seconds from server `resendAvailableAt` + clock offset. */
function computeResendSeconds(resendAvailableAt?: string, serverClockOffset = 0): number {
  if (!resendAvailableAt) {
    return VALIDATION_RULES.OTP_RESEND_FALLBACK_SECONDS;
  }
  const targetMs = Date.parse(resendAvailableAt);
  if (!Number.isFinite(targetMs)) {
    return VALIDATION_RULES.OTP_RESEND_FALLBACK_SECONDS;
  }
  const remaining = Math.ceil((targetMs - (Date.now() + serverClockOffset)) / 1000);
  return Math.max(0, remaining);
}

/** Onboarding Step 2: Verifies the 6-digit SMS OTP via `authService` and advances to Terms. */
export function OtpScreen() {
  const router = useRouter();
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);
  const serverClockOffset = useUiStore((s) => s.serverClockOffset);
  const { phone, otpRequestId, resendAvailableAt, flow } = useLocalSearchParams<{
    phone: string;
    otpRequestId?: string;
    resendAvailableAt?: string;
    flow?: string;
  }>();
  const isCommercialFlow = flow === ROLES.COMMERCIAL;

  const [otp, setOtp] = useState('');
  const [requestId, setRequestId] = useState(otpRequestId);
  const [countdown, setCountdown] = useState(() =>
    computeResendSeconds(resendAvailableAt, serverClockOffset),
  );
  const [submitting, setSubmitting] = useState(false);
  const { beginOperation, isCurrentOperation } = useScreenOwnership(() => {
    setSubmitting(false);
  });

  useEffect(() => {
    if (countdown === 0) return;

    const timer = setInterval(() => {
      setCountdown((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  const isOtpValid = VALIDATION_RULES.OTP_REGEX.test(otp);

  const handleVerify = async () => {
    if (!isOtpValid || submitting) return;
    const opId = beginOperation();
    setSubmitting(true);
    try {
      await authService.verifyPhoneOtp(
        {
          phone: phone ?? '',
          otp,
          otpRequestId: requestId,
        },
        isCommercialFlow ? ACCOUNT_SCOPES.COMMERCIAL : ACCOUNT_SCOPES.PERSONAL,
      );
      if (!isCurrentOperation(opId)) return;
      router.push(
        (isCommercialFlow ? '/onboarding/commercial-terms' : '/onboarding/terms') as Href,
      );
    } catch (error) {
      if (!isCurrentOperation(opId)) return;
      const message =
        error instanceof AppApiError
          ? error.userMessage
          : MESSAGES.onboarding.INVALID_OTP_BODY;
      Alert.alert(MESSAGES.onboarding.INVALID_OTP_TITLE, message);
    } finally {
      if (isCurrentOperation(opId)) {
        setSubmitting(false);
      }
    }
  };

  const handleResend = async () => {
    if (!phone) return;
    const opId = beginOperation();
    setOtp('');
    setCountdown(VALIDATION_RULES.OTP_RESEND_FALLBACK_SECONDS);
    try {
      const res = await authService.sendPhoneOtp(phone);
      if (!isCurrentOperation(opId)) return;
      setRequestId(res.otpRequestId);
      setCountdown(computeResendSeconds(res.resendAvailableAt, serverClockOffset));
      Alert.alert(
        MESSAGES.onboarding.OTP_RESENT_TITLE,
        isMockApiEnabled()
          ? MESSAGES.onboarding.OTP_RESENT_DEMO_BODY
          : MESSAGES.onboarding.OTP_RESENT_LIVE_BODY,
      );
    } catch (error) {
      if (!isCurrentOperation(opId)) return;
      const message =
        error instanceof AppApiError ? error.userMessage : MESSAGES.network.GENERIC_ERROR;
      showNotice(message, NOTICE_TONES.ERROR);
    }
  };

  const digits = Array.from(
    { length: VALIDATION_RULES.OTP_LENGTH },
    (_, index) => otp[index] || '',
  );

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

          <Text style={[styles.step, { color: theme.textSecondary }]}>
            {isCommercialFlow
              ? `${MESSAGES.onboarding.COMMERCIAL_BADGE.toUpperCase()} · ${MESSAGES.onboarding.COMMERCIAL_STEP_1_OF_3}`
              : MESSAGES.onboarding.STEP_2_OF_4}
          </Text>

          <Text style={[styles.title, { color: theme.text }]}>
            {MESSAGES.onboarding.OTP_TITLE}
          </Text>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.OTP_DESCRIPTION}
          </Text>

          <Text style={[styles.phone, { color: theme.text }]}>+91 {phone}</Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.OTP_LABEL}
          </Text>

          <View style={styles.otpContainer}>
            {digits.map((digit, index) => (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  {
                    borderColor: theme.backgroundElement,
                    backgroundColor: theme.buttonSecondary,
                  },
                  otp.length === index && {
                    borderColor: theme.text,
                    borderWidth: 2,
                  },
                ]}
              >
                <Text style={[styles.otpDigit, { color: theme.text }]}>{digit}</Text>
              </View>
            ))}

            <TextInput
              accessibilityLabel={MESSAGES.onboarding.OTP_LABEL}
              style={styles.hiddenInput}
              value={otp}
              onChangeText={(value) =>
                setOtp(stripNonDigits(value, VALIDATION_RULES.OTP_LENGTH))
              }
              keyboardType="number-pad"
              maxLength={VALIDATION_RULES.OTP_LENGTH}
              autoFocus
              caretHidden
            />
          </View>

          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <Text style={[styles.resendText, { color: theme.textSecondary }]}>
                {MESSAGES.onboarding.OTP_RESEND_COUNTDOWN(countdown)}
              </Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={MESSAGES.onboarding.OTP_RESEND_CTA}
                onPress={() => void handleResend()}
              >
                <Text style={[styles.resendLink, { color: theme.text }]}>
                  {MESSAGES.onboarding.OTP_RESEND_CTA}
                </Text>
              </Pressable>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.OTP_VERIFY_CTA}
            style={[
              styles.button,
              { backgroundColor: theme.buttonDark },
              (!isOtpValid || submitting) && styles.buttonDisabled,
            ]}
            disabled={!isOtpValid || submitting}
            onPress={() => void handleVerify()}
          >
            <Text style={[styles.buttonText, { color: theme.background }]}>
              {MESSAGES.onboarding.OTP_VERIFY_CTA}
            </Text>
          </Pressable>

          <Text style={[styles.privacy, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.OTP_PRIVACY_NOTE}
          </Text>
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
    marginBottom: 36,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  step: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 24,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 32,
  },
  description: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 14,
  },
  phone: {
    fontFamily: Fonts.bodyBold,
    fontSize: 17,
    marginTop: 8,
    marginBottom: 42,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 14,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
  },
  otpBox: {
    width: 43,
    height: 54,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: {
    fontFamily: Fonts.bodyBold,
    fontSize: 23,
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: 28,
    minHeight: 44,
    justifyContent: 'center',
  },
  resendText: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  resendLink: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  button: {
    height: 58,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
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
});
