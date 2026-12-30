import { useState } from 'react';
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
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { BadgeCheck, Camera, Trash2, User } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PROFILE_BIO_MAX_LENGTH } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { stripNonDigits } from '@/constants/ConstantsValidation';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app.store';
import { useAuthStore } from '@/store/auth.store';

/**
 * Edit Personal Info screen reached by tapping the identity row on Profile.
 * Supports picking a profile photo via `expo-image-picker` and updating name,
 * phone, email, and city in both `useAppStore` and `useAuthStore`.
 */
export function EditProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(profile.avatarUri);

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
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const digitsOnly = stripNonDigits(phone);
    if (!trimmedName) {
      Alert.alert(MESSAGES.profile.EDIT_TITLE, MESSAGES.profile.EDIT_INVALID_NAME);
      return;
    }
    if (digitsOnly.length < 10) {
      Alert.alert(MESSAGES.profile.EDIT_TITLE, MESSAGES.profile.EDIT_INVALID_PHONE);
      return;
    }

    const trimmedBio = bio.trim();
    const patch = {
      name: trimmedName,
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      bio: trimmedBio.length > 0 ? trimmedBio : undefined,
      avatarUri,
    };

    updateProfile(patch);

    if (authUser) {
      setAuthUser({
        ...authUser,
        name: trimmedName,
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        bio: trimmedBio.length > 0 ? trimmedBio : undefined,
        avatarUri,
      });
    }

    Alert.alert(MESSAGES.profile.EDIT_SAVED_TITLE, MESSAGES.profile.EDIT_SAVED_BODY, [
      { text: MESSAGES.bookings.CONFIRM_ACTION, onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerWrap}>
          <ScreenHeader
            title={MESSAGES.profile.EDIT_TITLE}
            subtitle={MESSAGES.profile.EDIT_SUBTITLE}
            showBack
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar & Verified Status Card */}
          <Card style={styles.avatarCard}>
            <View
              style={[
                styles.avatarCircle,
                {
                  borderColor: theme.primary,
                  backgroundColor: theme.buttonSecondary,
                },
              ]}
            >
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : (
                <User size={38} color={theme.text} />
              )}
            </View>

            <View style={styles.photoActions}>
              <Pressable
                onPress={handlePickPhoto}
                style={({ pressed }) => [
                  styles.photoButton,
                  { backgroundColor: theme.primary },
                  pressed && styles.pressed,
                ]}
              >
                <Camera size={15} color={theme.onPrimary} />
                <Text style={[styles.photoButtonText, { color: theme.onPrimary }]}>
                  {MESSAGES.profile.EDIT_CHANGE_PHOTO}
                </Text>
              </Pressable>

              {avatarUri ? (
                <Pressable
                  onPress={() => setAvatarUri(undefined)}
                  style={({ pressed }) => [
                    styles.photoButton,
                    { backgroundColor: theme.dangerBg },
                    pressed && styles.pressed,
                  ]}
                >
                  <Trash2 size={15} color={theme.dangerText} />
                  <Text style={[styles.photoButtonText, { color: theme.dangerText }]}>
                    {MESSAGES.profile.EDIT_REMOVE_PHOTO}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {profile.verified ? (
              <View style={styles.verifiedBlock}>
                <Pill
                  label={MESSAGES.profile.VERIFIED_BADGE}
                  tone="good"
                  icon={<BadgeCheck size={14} color={theme.successDark} />}
                />
                <Text style={[styles.oauthNote, { color: theme.textSecondary }]}>
                  {MESSAGES.profile.EDIT_OAUTH_NOTE}
                </Text>
              </View>
            ) : null}
          </Card>

          {/* Editable Form Card */}
          <Card style={styles.formCard}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {MESSAGES.profile.EDIT_NAME_LABEL}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {MESSAGES.profile.EDIT_PHONE_LABEL}
              </Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {MESSAGES.profile.EDIT_EMAIL_LABEL}
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="name@example.com"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {MESSAGES.profile.EDIT_CITY_LABEL}
              </Text>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="Bengaluru"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <View style={styles.bioLabelRow}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {MESSAGES.profile.EDIT_BIO_LABEL}
                </Text>
                <Text style={[styles.bioCounter, { color: theme.textSecondary }]}>
                  {MESSAGES.profile.EDIT_BIO_COUNTER(bio.length, PROFILE_BIO_MAX_LENGTH)}
                </Text>
              </View>
              <TextInput
                value={bio}
                onChangeText={setBio}
                maxLength={PROFILE_BIO_MAX_LENGTH}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                accessibilityLabel={MESSAGES.profile.EDIT_BIO_LABEL}
                placeholder={MESSAGES.profile.EDIT_BIO_PLACEHOLDER}
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  styles.bioInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.line,
                  },
                ]}
              />
            </View>
          </Card>

          <AppButton label={MESSAGES.profile.EDIT_SAVE_CTA} onPress={handleSave} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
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
    gap: 16,
  },
  avatarCard: {
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: Radii.pill,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: Radii.pill,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  photoButtonText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  verifiedBlock: {
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  oauthNote: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  formCard: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  bioLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bioCounter: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  input: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    minHeight: 48,
    borderRadius: Radii.sm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bioInput: {
    minHeight: 88,
  },
  pressed: {
    opacity: 0.75,
  },
});
