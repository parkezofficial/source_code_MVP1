import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertCircle, KeyRound, QrCode, ShieldCheck } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import {
  CHECK_IN_CHALLENGE_DEFAULTS,
  NOTICE_TONES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { stripNonDigits } from '@/constants/ConstantsValidation';
import { useTheme } from '@/hooks/use-theme';
import { AppApiError } from '@/middlewares/error.interceptor';
import { QrScannerModal } from '@/modules/booking/components/QrScannerModal';
import { bookingsService } from '@/services/bookings.service';
import { useUiStore } from '@/store/ui.store';

interface DriverCheckInCardProps {
  bookingId: string;
  /** External trigger to open the QR scanner modal (e.g. from the sticky bottom dock). */
  scannerOpen: boolean;
  onScannerOpenChange: (open: boolean) => void;
  /** Called after the backend verifies the QR token or 6-digit OTP and starts the session. */
  onVerified: () => void;
}

/**
 * Driver-side arrival verification card shown on a `CONFIRMED` booking:
 * lets the driver verify parking by scanning the owner's short-lived QR code
 * or typing the 6-digit OTP shown on the owner's Verify Booking screen.
 */
export function DriverCheckInCard({
  bookingId,
  scannerOpen,
  onScannerOpenChange,
  onVerified,
}: DriverCheckInCardProps) {
  const theme = useTheme();
  const showNotice = useUiStore((s) => s.showNotice);

  const [otpInput, setOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Sends either the typed 6-digit OTP (`pin`) or scanned QR string (`qrToken`)
   * to the check-in verification API. On success, clears input and triggers `onVerified`
   * so the live session timer starts immediately.
   */
  const submitVerification = async (payload: { pin?: string; qrToken?: string }) => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await bookingsService.checkInBooking(bookingId, payload);
      setOtpInput('');
      showNotice(MESSAGES.bookings.VERIFY_SUCCESS_NOTICE, NOTICE_TONES.SUCCESS);
      onVerified();
    } catch (error) {
      const msg =
        error instanceof AppApiError
          ? error.userMessage
          : MESSAGES.bookings.VERIFY_CODE_MISMATCH_ERROR;
      setErrorMessage(msg);
      showNotice(msg, NOTICE_TONES.ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  /** Validates that the manual OTP has all 6 digits before calling the verification API. */
  const handleOtpSubmit = () => {
    const clean = stripNonDigits(otpInput, CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH);
    if (clean.length !== CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH) {
      setErrorMessage(MESSAGES.bookings.VERIFY_INVALID_OTP_LENGTH);
      return;
    }
    void submitVerification({ pin: clean });
  };

  /** Closes the camera modal immediately after a QR scan and submits the raw QR token. */
  const handleQrScanned = (rawQr: string) => {
    onScannerOpenChange(false);
    void submitVerification({ qrToken: rawQr });
  };

  /** `__DEV__`-only helper to simulate scanning the owner's active QR in Expo Go / simulators. */
  const handleSimulateScan = () => {
    if (!__DEV__) return;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getDevActiveCheckInChallenge } = require('@/services/__mocks__/devMockHandler') as {
      getDevActiveCheckInChallenge: (id: string) => { qrToken: string } | undefined;
    };
    const active = getDevActiveCheckInChallenge(bookingId);
    onScannerOpenChange(false);
    void submitVerification({
      qrToken: active?.qrToken ?? `${CHECK_IN_CHALLENGE_DEFAULTS.QR_SCHEME}?b=${bookingId}&n=DEV&exp=0&sig=0`,
    });
  };

  return (
    <>
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <View style={[styles.iconBox, { backgroundColor: theme.buttonSecondary }]}>
            <ShieldCheck size={18} color={theme.text} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: theme.text }]}>
              {MESSAGES.bookings.VERIFY_SECTION_TITLE}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {MESSAGES.bookings.VERIFY_SECTION_SUBTITLE}
            </Text>
          </View>
        </View>

        <AppButton
          label={MESSAGES.bookings.VERIFY_SCAN_QR_CTA}
          tone="primary"
          icon={<QrCode size={17} color={theme.onPrimary} />}
          disabled={submitting}
          onPress={() => onScannerOpenChange(true)}
        />

        <View style={styles.dividerRow}>
          <View style={[styles.line, { backgroundColor: theme.line }]} />
          <Text style={[styles.orLabel, { color: theme.textSecondary }]}>
            {MESSAGES.bookings.VERIFY_OTP_LABEL}
          </Text>
          <View style={[styles.line, { backgroundColor: theme.line }]} />
        </View>

        <View style={styles.otpRow}>
          <TextInput
            value={otpInput}
            onChangeText={(text) => {
              setOtpInput(stripNonDigits(text, CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH));
              if (errorMessage) setErrorMessage(null);
            }}
            keyboardType="number-pad"
            maxLength={CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH}
            placeholder={MESSAGES.bookings.VERIFY_OTP_PLACEHOLDER}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={MESSAGES.bookings.VERIFY_OTP_PLACEHOLDER}
            style={[
              styles.otpInput,
              TabularNums,
              {
                color: theme.text,
                backgroundColor: theme.background,
                borderColor: errorMessage ? theme.danger : theme.line,
              },
            ]}
          />
        </View>

        {errorMessage ? (
          <View style={[styles.errorBox, { backgroundColor: theme.dangerBg }]}>
            <AlertCircle size={15} color={theme.dangerText} />
            <Text style={[styles.errorText, { color: theme.dangerText }]}>
              {errorMessage}
            </Text>
          </View>
        ) : null}

        <AppButton
          label={
            submitting
              ? MESSAGES.bookings.VERIFY_CHECKING
              : MESSAGES.bookings.VERIFY_SUBMIT_OTP_CTA
          }
          tone="dark"
          icon={<KeyRound size={16} color={theme.onDark} />}
          disabled={submitting}
          onPress={handleOtpSubmit}
        />
      </Card>

      <QrScannerModal
        visible={scannerOpen}
        onClose={() => onScannerOpenChange(false)}
        onScanned={handleQrScanned}
        onSimulateScan={__DEV__ ? handleSimulateScan : undefined}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  orLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  otpRow: {
    width: '100%',
  },
  otpInput: {
    minHeight: 52,
    borderRadius: Radii.sm,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: Fonts.heading,
    fontSize: 22,
    letterSpacing: 6,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.sm,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    lineHeight: 17,
  },
});
