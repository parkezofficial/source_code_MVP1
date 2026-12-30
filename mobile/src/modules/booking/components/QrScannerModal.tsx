import { useEffect, useRef } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Camera, QrCode, X } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Colors, Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

interface QrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (payload: string) => void;
  /** Optional `__DEV__`-only callback to simulate a scan in simulators/Expo Go. */
  onSimulateScan?: () => void;
}

/**
 * Live `expo-camera` QR scanner modal for drivers verifying arrival at a private parking spot.
 * Handles camera permissions gracefully and locks out duplicate scan callbacks per session.
 */
export function QrScannerModal({
  visible,
  onClose,
  onScanned,
  onSimulateScan,
}: QrScannerModalProps) {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const hasScannedRef = useRef(false);

  // Reset single-scan lock every time the modal reopens so the driver can scan again if needed.
  useEffect(() => {
    if (visible) {
      hasScannedRef.current = false;
    }
  }, [visible]);

  /** Guards against rapid duplicate camera frames firing `onScanned` multiple times. */
  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (hasScannedRef.current || !result.data) return;
    hasScannedRef.current = true;
    onScanned(result.data);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.safe, { backgroundColor: Colors.dark.background }]}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.titleRow}>
            <QrCode size={20} color={Colors.dark.primary} />
            <Text style={[styles.title, { color: Colors.dark.text }]}>
              {MESSAGES.bookings.SCANNER_TITLE}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.bookings.SCANNER_CLOSE_CTA}
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: Colors.dark.surface }]}
          >
            <X size={20} color={Colors.dark.text} />
          </Pressable>
        </View>

        {!permission ? (
          <View style={styles.centerBox} />
        ) : !permission.granted ? (
          <View style={styles.centerBox}>
            <Card style={styles.permissionCard}>
              <Camera size={32} color={theme.text} />
              <Text style={[styles.permTitle, { color: theme.text }]}>
                {MESSAGES.bookings.SCANNER_PERMISSION_TITLE}
              </Text>
              <Text style={[styles.permBody, { color: theme.textSecondary }]}>
                {MESSAGES.bookings.SCANNER_PERMISSION_BODY}
              </Text>
              <AppButton
                label={MESSAGES.bookings.SCANNER_GRANT_CTA}
                onPress={() => void requestPermission()}
              />
              {__DEV__ && onSimulateScan ? (
                <AppButton
                  label={MESSAGES.bookings.SCANNER_DEV_SIMULATE_CTA}
                  tone="secondary"
                  onPress={onSimulateScan}
                />
              ) : null}
            </Card>
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcodeScanned}
            />

            {/* Viewfinder Overlay */}
            <View style={styles.overlay}>
              <View style={[styles.viewfinder, { borderColor: Colors.dark.primary }]} />
              <Text style={[styles.hintText, { color: Colors.dark.text }]}>
                {MESSAGES.bookings.SCANNER_HINT}
              </Text>

              {__DEV__ && onSimulateScan ? (
                <View style={styles.devActionWrap}>
                  <AppButton
                    label={MESSAGES.bookings.SCANNER_DEV_SIMULATE_CTA}
                    tone="primary"
                    onPress={onSimulateScan}
                  />
                </View>
              ) : null}
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontFamily: Fonts.headingMedium,
    fontSize: 17,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  permissionCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  permTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    textAlign: 'center',
  },
  permBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  cameraWrap: {
    flex: 1,
    overflow: 'hidden',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 20,
    backgroundColor: 'rgba(4,4,4,0.35)',
  },
  viewfinder: {
    width: 240,
    height: 240,
    borderRadius: Radii.xl,
    borderWidth: 3,
    backgroundColor: 'transparent',
  },
  hintText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  devActionWrap: {
    width: '100%',
    marginTop: 8,
  },
});
