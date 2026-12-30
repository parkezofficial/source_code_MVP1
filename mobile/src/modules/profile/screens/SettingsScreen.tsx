import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import {
  BadgeCheck,
  ChevronRight,
  FileText,
  Info,
  LogOut,
  Monitor,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppSwitch } from '@/components/AppSwitch';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PROFILE_DEFAULTS, THEME_PREFERENCES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { getVerificationStatusInfo } from '@/modules/profile/profileHelpers';
import { authService } from '@/services/auth.service';
import { useAppStore } from '@/store/app.store';
import { useUiStore } from '@/store/ui.store';
import type { NotificationPreferences, ThemePreference } from '@/types/TypesDomain';

/**
 * Settings screen providing:
 * - Live Light / Dark / System theme selector (persisted via `useUiStore`)
 * - Granular notification preference toggles
 * - Account & legal shortcuts (Gov ID status, Community Terms, App Version)
 * - Log Out and Delete Account actions with confirmation dialogs
 */
export function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();

  const themePreference = useUiStore((s) => s.themePreference);
  const setThemePreference = useUiStore((s) => s.setThemePreference);
  const notificationPrefs = useUiStore((s) => s.notificationPrefs);
  const updateNotificationPref = useUiStore((s) => s.updateNotificationPref);
  const profile = useAppStore((s) => s.profile);
  const resetLocalProfileData = useAppStore((s) => s.resetLocalProfileData);
  const verification = getVerificationStatusInfo(profile);

  const themeOptions: {
    key: ThemePreference;
    label: string;
    icon: (color: string) => React.ReactNode;
  }[] = [
    {
      key: THEME_PREFERENCES.SYSTEM,
      label: MESSAGES.profile.SETTINGS_THEME_SYSTEM,
      icon: (color) => <Monitor size={16} color={color} />,
    },
    {
      key: THEME_PREFERENCES.LIGHT,
      label: MESSAGES.profile.SETTINGS_THEME_LIGHT,
      icon: (color) => <Sun size={16} color={color} />,
    },
    {
      key: THEME_PREFERENCES.DARK,
      label: MESSAGES.profile.SETTINGS_THEME_DARK,
      icon: (color) => <Moon size={16} color={color} />,
    },
  ];

  const notificationRows: {
    key: keyof NotificationPreferences;
    title: string;
    description: string;
  }[] = [
    {
      key: 'bookingUpdates',
      title: MESSAGES.profile.SETTINGS_NOTIF_BOOKINGS,
      description: MESSAGES.profile.SETTINGS_NOTIF_BOOKINGS_DESC,
    },
    {
      key: 'timerAlerts',
      title: MESSAGES.profile.SETTINGS_NOTIF_TIMERS,
      description: MESSAGES.profile.SETTINGS_NOTIF_TIMERS_DESC,
    },
    {
      key: 'hostMessages',
      title: MESSAGES.profile.SETTINGS_NOTIF_CHAT,
      description: MESSAGES.profile.SETTINGS_NOTIF_CHAT_DESC,
    },
    {
      key: 'referralRewards',
      title: MESSAGES.profile.SETTINGS_NOTIF_REFERRALS,
      description: MESSAGES.profile.SETTINGS_NOTIF_REFERRALS_DESC,
    },
    {
      key: 'promotions',
      title: MESSAGES.profile.SETTINGS_NOTIF_PROMOS,
      description: MESSAGES.profile.SETTINGS_NOTIF_PROMOS_DESC,
    },
  ];

  const handleLogOut = () => {
    Alert.alert(
      MESSAGES.profile.SETTINGS_LOGOUT_CONFIRM_TITLE,
      MESSAGES.profile.SETTINGS_LOGOUT_CONFIRM_BODY,
      [
        { text: MESSAGES.profile.SETTINGS_CANCEL, style: 'cancel' },
        {
          text: MESSAGES.profile.SETTINGS_LOGOUT_CTA,
          style: 'destructive',
          onPress: async () => {
            await authService.logout();
            router.replace('/onboarding');
          },
        },
      ],
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      MESSAGES.profile.SETTINGS_DELETE_CONFIRM_TITLE,
      MESSAGES.profile.SETTINGS_DELETE_CONFIRM_BODY,
      [
        { text: MESSAGES.profile.SETTINGS_CANCEL, style: 'cancel' },
        {
          text: MESSAGES.profile.SETTINGS_DELETE_CTA,
          style: 'destructive',
          onPress: async () => {
            resetLocalProfileData();
            await authService.logout();
            router.replace('/onboarding');
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.SETTINGS_TITLE}
          subtitle={MESSAGES.profile.SETTINGS_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance / Theme Selector */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_APPEARANCE_TITLE}
            </Text>
            <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
              {MESSAGES.profile.SETTINGS_APPEARANCE_SUBTITLE}
            </Text>
          </View>

          <View style={[styles.themeSelector, { backgroundColor: theme.buttonSecondary }]}>
            {themeOptions.map((option) => {
              const active = themePreference === option.key;
              const fg = active ? theme.onPrimary : theme.textSecondary;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setThemePreference(option.key)}
                  style={[
                    styles.themeOption,
                    active && { backgroundColor: theme.primary },
                  ]}
                >
                  {option.icon(fg)}
                  <Text style={[styles.themeOptionText, { color: fg }]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Notification Preferences */}
        <Card padded={false} style={styles.listCard}>
          <View style={styles.cardTitlePad}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_NOTIFICATIONS_TITLE}
            </Text>
          </View>

          {notificationRows.map((row, index) => (
            <View
              key={row.key}
              style={[
                styles.toggleRow,
                index < notificationRows.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.line,
                },
              ]}
            >
              <View style={styles.toggleText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{row.title}</Text>
                <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>
                  {row.description}
                </Text>
              </View>
              <AppSwitch
                value={notificationPrefs[row.key]}
                accessibilityLabel={row.title}
                onValueChange={(value) => updateNotificationPref(row.key, value)}
              />
            </View>
          ))}
        </Card>

        {/* Account & Legal */}
        <Card padded={false} style={styles.listCard}>
          <View style={styles.cardTitlePad}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_ACCOUNT_TITLE}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.profile.SETTINGS_GOV_ID_LABEL}
            onPress={() => router.push('/profile/verify' as Href)}
            style={({ pressed }) => [
              styles.infoRow,
              {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.line,
              },
              pressed && styles.pressed,
            ]}
          >
            <BadgeCheck size={19} color={theme.success} />
            <Text style={[styles.infoLabel, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_GOV_ID_LABEL}
            </Text>
            <Pill label={verification.label} tone={verification.tone} />
            <ChevronRight size={18} color={theme.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/profile/terms' as Href)}
            style={({ pressed }) => [
              styles.infoRow,
              {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.line,
              },
              pressed && styles.pressed,
            ]}
          >
            <FileText size={19} color={theme.textSecondary} />
            <Text style={[styles.infoLabel, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_TERMS_LABEL}
            </Text>
            <ChevronRight size={18} color={theme.textSecondary} />
          </Pressable>

          <View style={styles.infoRow}>
            <Info size={19} color={theme.textSecondary} />
            <Text style={[styles.infoLabel, { color: theme.text }]}>
              {MESSAGES.profile.SETTINGS_VERSION_LABEL}
            </Text>
            <Text style={[styles.versionValue, { color: theme.textSecondary }]}>
              v{PROFILE_DEFAULTS.APP_VERSION}
            </Text>
          </View>
        </Card>

        {/* Session & Danger Zone */}
        <Card style={styles.dangerCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.SETTINGS_DANGER_TITLE}
          </Text>
          <AppButton
            label={MESSAGES.profile.SETTINGS_LOGOUT_CTA}
            tone="secondary"
            icon={<LogOut size={17} color={theme.text} />}
            onPress={handleLogOut}
          />
          <AppButton
            label={MESSAGES.profile.SETTINGS_DELETE_CTA}
            tone="danger"
            icon={<Trash2 size={17} color={theme.onDark} />}
            onPress={handleDeleteAccount}
          />
        </Card>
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
    gap: 16,
  },
  sectionCard: {
    gap: 14,
  },
  sectionHeader: {
    gap: 2,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  sectionSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  themeSelector: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.sm,
    gap: 4,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
  },
  themeOptionText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  listCard: {
    overflow: 'hidden',
  },
  cardTitlePad: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  rowDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  infoLabel: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  versionValue: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
  },
  dangerCard: {
    gap: 10,
  },
  pressed: {
    opacity: 0.72,
  },
});
