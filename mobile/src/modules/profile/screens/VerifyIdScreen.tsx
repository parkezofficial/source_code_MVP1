import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  GOV_ID_DOC_TYPES,
  NOTICE_TONES,
  UPLOAD_PURPOSES,
  VERIFICATION_STATUS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { getVerificationStatusInfo } from '@/modules/profile/profileHelpers';
import { uploadsService } from '@/services/uploads.service';
import { verificationsService } from '@/services/verifications.service';
import { useAppStore } from '@/store/app.store';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';
import type { GovIdDocType } from '@/types/TypesDomain';

type PhotoSlot = 'front' | 'back' | 'selfie';

/**
 * Post-Signup Government ID Verification screen (`E1`, `/profile/verify`):
 * - Lets users choose Aadhaar, Driving License, or Passport and attach Front, Back, and Selfie photos
 * - Uploads images via `uploadsService.uploadPhotoWithPresign` (`UPLOAD_PURPOSES.GOV_ID`)
 * - Never writes Gov ID images to `expo-image` disk cache (`cachePolicy="none"`) or `MMKV`
 */
export function VerifyIdScreen() {
  const theme = useTheme();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);
  const showNotice = useUiStore((s) => s.showNotice);

  const [docType, setDocType] = useState<GovIdDocType>(GOV_ID_DOC_TYPES.AADHAAR);
  const [frontUri, setFrontUri] = useState<string | undefined>(undefined);
  const [backUri, setBackUri] = useState<string | undefined>(undefined);
  const [selfieUri, setSelfieUri] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const verification = getVerificationStatusInfo(profile);

  const docOptions: { key: GovIdDocType; label: string }[] = [
    { key: GOV_ID_DOC_TYPES.AADHAAR, label: MESSAGES.profile.VERIFY_ID_DOC_AADHAAR },
    { key: GOV_ID_DOC_TYPES.DRIVING_LICENSE, label: MESSAGES.profile.VERIFY_ID_DOC_DL },
    { key: GOV_ID_DOC_TYPES.PASSPORT, label: MESSAGES.profile.VERIFY_ID_DOC_PASSPORT },
  ];

  const handlePickSlot = async (slot: PhotoSlot) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        MESSAGES.profile.EDIT_PHOTO_PERMISSION_TITLE,
        MESSAGES.profile.EDIT_PHOTO_PERMISSION_BODY,
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (result.canceled || !result.assets[0]?.uri) {
      return;
    }

    const uri = result.assets[0].uri;
    if (slot === 'front') setFrontUri(uri);
    else if (slot === 'back') setBackUri(uri);
    else setSelfieUri(uri);
  };

  const handleSubmit = async () => {
    if (!frontUri || !backUri || !selfieUri) {
      Alert.alert(
        MESSAGES.profile.VERIFY_ID_TITLE,
        MESSAGES.profile.VERIFY_ID_MISSING_PHOTOS,
      );
      return;
    }

    setSubmitting(true);
    try {
      const [frontPhotoUrl, backPhotoUrl, selfiePhotoUrl] = await Promise.all([
        uploadsService.uploadPhotoWithPresign(frontUri, UPLOAD_PURPOSES.GOV_ID),
        uploadsService.uploadPhotoWithPresign(backUri, UPLOAD_PURPOSES.GOV_ID),
        uploadsService.uploadPhotoWithPresign(selfieUri, UPLOAD_PURPOSES.GOV_ID),
      ]);

      const response = await verificationsService.submitGovId({
        docType,
        frontPhotoUrl,
        backPhotoUrl,
        selfiePhotoUrl,
      });

      const isVerified = response.status === VERIFICATION_STATUS.VERIFIED;
      updateProfile({
        verified: isVerified,
        verificationStatus: response.status,
      });
      if (authUser) {
        setAuthUser({ ...authUser, verified: isVerified });
      }
      // Clear local preview references immediately after upload
      setFrontUri(undefined);
      setBackUri(undefined);
      setSelfieUri(undefined);
      showNotice(MESSAGES.profile.VERIFY_ID_SUBMITTED_NOTICE, NOTICE_TONES.SUCCESS);
    } catch {
      showNotice(MESSAGES.network.GENERIC_ERROR, NOTICE_TONES.ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevMarkVerified = () => {
    updateProfile({
      verified: true,
      verificationStatus: VERIFICATION_STATUS.VERIFIED,
    });
    if (authUser) {
      setAuthUser({ ...authUser, verified: true });
    }
    showNotice(MESSAGES.profile.VERIFY_ID_STATUS_VERIFIED, NOTICE_TONES.SUCCESS);
  };

  const slots: { key: PhotoSlot; label: string; uri?: string }[] = [
    { key: 'front', label: MESSAGES.profile.VERIFY_ID_FRONT_LABEL, uri: frontUri },
    { key: 'back', label: MESSAGES.profile.VERIFY_ID_BACK_LABEL, uri: backUri },
    { key: 'selfie', label: MESSAGES.profile.VERIFY_ID_SELFIE_LABEL, uri: selfieUri },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.VERIFY_ID_TITLE}
          subtitle={MESSAGES.profile.VERIFY_ID_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Summary Card */}
        <Card style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={styles.statusTitleRow}>
              {verification.status === VERIFICATION_STATUS.VERIFIED ? (
                <BadgeCheck size={22} color={theme.success} />
              ) : verification.status === VERIFICATION_STATUS.PENDING ? (
                <Clock size={22} color={theme.warningText} />
              ) : (
                <ShieldCheck size={22} color={theme.text} />
              )}
              <Text style={[styles.statusHeading, { color: theme.text }]}>
                {verification.label}
              </Text>
            </View>
            <Pill label={verification.label} tone={verification.tone} />
          </View>

          <Text style={[styles.statusBody, { color: theme.textSecondary }]}>
            {verification.status === VERIFICATION_STATUS.VERIFIED
              ? MESSAGES.profile.VERIFY_ID_VERIFIED_BODY
              : verification.status === VERIFICATION_STATUS.PENDING
                ? MESSAGES.profile.VERIFY_ID_PENDING_BODY
                : MESSAGES.profile.VERIFY_ID_PRIVACY_NOTE}
          </Text>

          {__DEV__ && verification.status === VERIFICATION_STATUS.PENDING ? (
            <AppButton
              label={MESSAGES.profile.VERIFY_ID_DEV_APPROVE_CTA}
              tone="secondary"
              onPress={handleDevMarkVerified}
            />
          ) : null}
        </Card>

        {/* Privacy Notice */}
        <Card style={[styles.privacyCard, { backgroundColor: theme.surface }]}>
          <View style={styles.privacyRow}>
            <Lock size={16} color={theme.textSecondary} />
            <Text style={[styles.privacyText, { color: theme.textSecondary }]}>
              {MESSAGES.profile.VERIFY_ID_PRIVACY_NOTE}
            </Text>
          </View>
        </Card>

        {/* Document Type & Upload Form */}
        <Card style={styles.formCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.VERIFY_ID_DOC_SECTION}
          </Text>
          <View style={styles.docChipRow}>
            {docOptions.map((option) => {
              const active = docType === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setDocType(option.key)}
                  style={[
                    styles.docChip,
                    {
                      backgroundColor: active ? theme.chipActiveBg : theme.background,
                      borderColor: active ? theme.chipActiveBg : theme.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.docChipText,
                      { color: active ? theme.chipActiveText : theme.text },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={styles.formCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.VERIFY_ID_PHOTOS_SECTION}
          </Text>

          <View style={styles.slotsList}>
            {slots.map((slot) => (
              <View
                key={slot.key}
                style={[
                  styles.slotRow,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              >
                {slot.uri ? (
                  <Image
                    source={{ uri: slot.uri }}
                    cachePolicy="none"
                    style={styles.slotPreview}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.slotPlaceholder,
                      { backgroundColor: theme.buttonSecondary },
                    ]}
                  >
                    <Camera size={20} color={theme.textSecondary} />
                  </View>
                )}

                <View style={styles.slotText}>
                  <Text style={[styles.slotLabel, { color: theme.text }]}>
                    {slot.label}
                  </Text>
                  {slot.uri ? (
                    <View style={styles.attachedRow}>
                      <CheckCircle2 size={13} color={theme.success} />
                      <Text style={[styles.attachedText, { color: theme.successDark }]}>
                        Ready to upload
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${slot.uri ? MESSAGES.profile.VERIFY_ID_RETAKE_CTA : MESSAGES.profile.VERIFY_ID_PICK_CTA} ${slot.label}`}
                  onPress={() => void handlePickSlot(slot.key)}
                  style={({ pressed }) => [
                    styles.slotButton,
                    { backgroundColor: theme.buttonSecondary },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.slotButtonText, { color: theme.text }]}>
                    {slot.uri
                      ? MESSAGES.profile.VERIFY_ID_RETAKE_CTA
                      : MESSAGES.profile.VERIFY_ID_PICK_CTA}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        </Card>

        <AppButton
          label={
            submitting
              ? MESSAGES.profile.VERIFY_ID_SUBMITTING
              : MESSAGES.profile.VERIFY_ID_SUBMIT_CTA
          }
          disabled={submitting}
          onPress={() => void handleSubmit()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 14,
  },
  statusCard: {
    gap: 10,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusHeading: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  statusBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  privacyCard: {
    paddingVertical: 12,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  privacyText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  formCard: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  docChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  docChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  docChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  slotsList: {
    gap: 10,
  },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  slotPreview: {
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
  },
  slotPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotText: {
    flex: 1,
    gap: 2,
  },
  slotLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  attachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attachedText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  slotButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: Radii.pill,
    justifyContent: 'center',
  },
  slotButtonText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.72,
  },
});
