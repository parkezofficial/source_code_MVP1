import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { QrCode } from 'lucide-react-native';

import { MESSAGES } from '@/constants/ConstantsMessages';
import { Colors, Fonts, Radii, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

const MIN_QR_SIZE = 80;
const MAX_QR_SIZE = 320;
const DEFAULT_QR_SIZE = 180;

export interface QRCodeDisplayProps {
  /** Payload encoded inside the QR code (e.g., booking ticket token or gate pass). */
  value: string;
  /** QR code width/height in pixels. Clamped between `80` and `320` for reliable scanning. */
  size?: number;
  /** Optional title displayed above the QR code. */
  label?: string;
  /** Optional helper caption displayed below the QR code. Defaults to standard scan hint. */
  caption?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Renders a high-contrast scannable QR code card for booking check-in and commercial gate entry.
 * Always wraps the QR matrix in a light frame (`Colors.light.surface`) so optical scanners
 * can read it reliably even when the user's phone is in Dark Mode.
 */
export function QRCodeDisplay({
  value,
  size = DEFAULT_QR_SIZE,
  label,
  caption = MESSAGES.uiKit.QR_SCAN_HINT,
  style,
}: QRCodeDisplayProps) {
  const theme = useTheme();
  const payload = value.trim();
  const safeSize = Math.min(MAX_QR_SIZE, Math.max(MIN_QR_SIZE, Math.round(size)));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.line,
        },
        style,
      ]}
    >
      {label?.trim() ? (
        <Text style={[styles.label, { color: theme.text }]}>{label.trim()}</Text>
      ) : null}

      {payload ? (
        <View
          accessibilityLabel={label?.trim() || MESSAGES.uiKit.QR_SCAN_HINT}
          style={[styles.qrFrame, { backgroundColor: Colors.light.surface }]}
        >
          <QRCode
            value={payload}
            size={safeSize}
            color={Colors.light.text}
            backgroundColor={Colors.light.surface}
          />
        </View>
      ) : (
        <View
          style={[
            styles.emptyFrame,
            {
              width: safeSize,
              height: safeSize,
              backgroundColor: theme.buttonSecondary,
            },
          ]}
        >
          <QrCode size={32} color={theme.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {MESSAGES.uiKit.QR_UNAVAILABLE}
          </Text>
        </View>
      )}

      {caption?.trim() ? (
        <Text style={[styles.caption, { color: theme.textSecondary }]}>
          {caption.trim()}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    borderWidth: 1,
    padding: Spacing.three,
    alignItems: 'center',
    gap: 12,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    textAlign: 'center',
  },
  qrFrame: {
    padding: Spacing.three,
    borderRadius: 16,
  },
  emptyFrame: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  emptyText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    textAlign: 'center',
  },
  caption: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
