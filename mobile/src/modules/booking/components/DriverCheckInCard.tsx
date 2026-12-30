import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertCircle, KeyRound, QrCode, ShieldCheck } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { CHECK_IN_CHALLENGE_DEFAULTS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { QrScannerModal } from '@/modules/booking/components/QrScannerModal';
import { useDriverCheckIn } from '@/modules/booking/hooks/useDriverCheckIn';

interface DriverCheckInCardProps {
  bookingId: string;
  /** External trigger to open the QR scanner modal (e.g. from the sticky bottom dock). */
  scannerOpen: boolean;
  onScannerOpenChange: (open: boolean) => void;
  /** Called after the backend verifies the QR token or 6-digit OTP and starts the session. */
  onVerified: () => void;
}

/**
 * Pure presentation card shown on a Driver's `CONFIRMED` booking screen.
 * Delegates all API calls, validation, and error/notice handling to `useDriverCheckIn`.
 */
export function DriverCheckInCard({
  bookingId,
  scannerOpen,
  onScannerOpenChange,
  onVerified,
}: DriverCheckInCardProps) {
  const theme = useTheme();
  const {
    otpInput,
    submitting,
    errorMessage,
    handleOtpChange,
    handleOtpSubmit,
    handleQrScanned,
    handleSimulateScan,
  } = useDriverCheckIn({
    bookingId,
    onVerified,
    onCloseScanner: () => onScannerOpenChange(false),
  });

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
            onChangeText={handleOtpChange}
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
