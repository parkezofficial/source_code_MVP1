import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Fonts } from '@/constants/ConstantsTheme';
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

import { NOTICE_TONES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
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

/** Onboarding Step 1: Collects and validates the user's 10-digit mobile number before requesting OTP. */
export function PhoneScreen() {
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
    formState: { isValid, errors, touchedFields },
  } = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneFormSchema),
    mode: 'onChange',
    defaultValues: { phone: '' },
  });

  const phoneError = touchedFields.phone ? errors.phone?.message : undefined;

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
          <Text style={[styles.step, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.STEP_1_OF_4}
          </Text>

          <Text style={[styles.title, { color: theme.text }]}>
            {MESSAGES.onboarding.PHONE_TITLE}
          </Text>

          <Text style={[styles.description, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.PHONE_DESCRIPTION}
          </Text>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.PHONE_LABEL}
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                borderColor: phoneError ? theme.dangerBorder : theme.backgroundElement,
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
                  accessibilityLabel={MESSAGES.onboarding.PHONE_LABEL}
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

          {phoneError ? (
            <Text
              accessibilityRole="alert"
              style={[styles.errorText, { color: theme.dangerText }]}
            >
              {phoneError}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.PHONE_CONTINUE_CTA}
            style={[
              styles.button,
              { backgroundColor: theme.buttonDark },
              (!isValid || submitting) && styles.buttonDisabled,
            ]}
            disabled={!isValid || submitting}
            onPress={() => void handleSubmit(onSubmit)()}
          >
            <Text style={[styles.buttonText, { color: theme.background }]}>
              {MESSAGES.onboarding.PHONE_CONTINUE_CTA}
            </Text>
          </Pressable>

          <Text style={[styles.privacy, { color: theme.textSecondary }]}>
            {MESSAGES.onboarding.PHONE_PRIVACY_NOTE}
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
    paddingTop: 48,
    paddingBottom: 32,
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
    lineHeight: 39,
  },
  description: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 14,
    marginBottom: 42,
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
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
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
});
