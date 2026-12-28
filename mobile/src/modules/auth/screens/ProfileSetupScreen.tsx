import { useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, User } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ROLE_LANDING_ROUTES } from '@/constants/ConstantsAppConfig';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';

const BIO_MAX_LENGTH = 140;

/**
 * Onboarding Step A7 (Optional): Lets Driver and Private Space Owner users add a
 * profile photo and short bio before entering their role workspace, or skip directly.
 */
export function ProfileSetupScreen() {
  const router = useRouter();
  const theme = useTheme();
  const activeRole = useRoleStore((s) => s.activeRole);
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [avatarUri, setAvatarUri] = useState<string | undefined>(profile.avatarUri);
  const [bio, setBio] = useState(profile.bio ?? '');

  const handlePickPhoto = async () => {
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
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSaveAndContinue = () => {
    updateProfile({
      avatarUri,
      bio: bio.trim() || undefined,
    });
    router.replace(ROLE_LANDING_ROUTES[activeRole] as Href);
  };

  const handleSkip = () => {
    router.replace(ROLE_LANDING_ROUTES[activeRole] as Href);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={MESSAGES.onboarding.PROFILE_SETUP_TITLE}
          subtitle={MESSAGES.onboarding.PROFILE_SETUP_SUBTITLE}
          showBack
        />

        <View style={styles.pillRow}>
          <Pill label={MESSAGES.onboarding.PROFILE_SETUP_PILL} tone="soft" />
        </View>

        <Card style={styles.card}>
          <View style={styles.avatarSection}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                avatarUri
                  ? MESSAGES.onboarding.PROFILE_SETUP_CHANGE_PHOTO
                  : MESSAGES.onboarding.PROFILE_SETUP_ADD_PHOTO
              }
              onPress={handlePickPhoto}
              style={({ pressed }) => [
                styles.avatarCircle,
                {
                  backgroundColor: theme.buttonSecondary,
                  borderColor: theme.line,
                },
                pressed && styles.pressed,
              ]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <User size={40} color={theme.textSecondary} />
              )}
              <View style={[styles.cameraBadge, { backgroundColor: theme.primary }]}>
                <Camera size={14} color={theme.onPrimary} />
              </View>
            </Pressable>

            <View style={styles.photoActions}>
              <Pressable onPress={handlePickPhoto} hitSlop={8}>
                <Text style={[styles.photoActionText, { color: theme.cobalt }]}>
                  {avatarUri
                    ? MESSAGES.onboarding.PROFILE_SETUP_CHANGE_PHOTO
                    : MESSAGES.onboarding.PROFILE_SETUP_ADD_PHOTO}
                </Text>
              </Pressable>

              {avatarUri ? (
                <Pressable onPress={() => setAvatarUri(undefined)} hitSlop={8}>
                  <Text style={[styles.photoActionText, { color: theme.dangerText }]}>
                    {MESSAGES.onboarding.PROFILE_SETUP_REMOVE_PHOTO}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.bioSection}>
            <View style={styles.bioLabelRow}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {MESSAGES.onboarding.PROFILE_SETUP_BIO_LABEL}
              </Text>
              <Text style={[styles.counter, { color: theme.textSecondary }]}>
                {bio.length}/{BIO_MAX_LENGTH}
              </Text>
            </View>

            <TextInput
              accessibilityLabel={MESSAGES.onboarding.PROFILE_SETUP_BIO_LABEL}
              value={bio}
              onChangeText={(value) => setBio(value.slice(0, BIO_MAX_LENGTH))}
              placeholder={MESSAGES.onboarding.PROFILE_SETUP_BIO_PLACEHOLDER}
              placeholderTextColor={theme.textSecondary}
              multiline
              maxLength={BIO_MAX_LENGTH}
              textAlignVertical="top"
              style={[
                styles.bioInput,
                {
                  color: theme.text,
                  backgroundColor: theme.buttonSecondary,
                  borderColor: theme.line,
                },
              ]}
            />
          </View>
        </Card>

        <View style={styles.actions}>
          <AppButton
            label={MESSAGES.onboarding.PROFILE_SETUP_SAVE_CTA}
            tone="primary"
            onPress={handleSaveAndContinue}
          />
          <AppButton
            label={MESSAGES.onboarding.PROFILE_SETUP_SKIP_CTA}
            tone="secondary"
            onPress={handleSkip}
          />
        </View>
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
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
  },
  pillRow: {
    marginTop: Spacing.one,
    marginBottom: Spacing.three,
  },
  card: {
    gap: 20,
  },
  avatarSection: {
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  cameraBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  photoActionText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  bioSection: {
    gap: Spacing.two,
  },
  bioLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  counter: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  bioInput: {
    minHeight: 104,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    marginTop: 22,
    gap: 10,
  },
  pressed: {
    opacity: 0.8,
  },
});

