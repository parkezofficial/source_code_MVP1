import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import {
  BadgeCheck,
  CalendarClock,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Gift,
  Heart,
  Settings,
  Star,
  User,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import {
  ROLE_LANDING_ROUTES,
  ROLE_NAMES,
  SWITCHABLE_ROLES,
} from '@/constants/ConstantsAppConfig';
import { PROFILE_DEFAULTS, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { ProfileMenuRow } from '@/modules/profile/components/ProfileMenuRow';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';
import { formatMoney } from '@/utils/formatters';

/**
 * Primary Profile tab screen:
 * - Elevated identity card (avatar, verified name, phone, and My Rating row)
 * - Clean menu list for Bookings, Favourites, Payments, Referrals, Help, and Settings
 * - Temporary Role Switcher card (kept inline until moved to a dedicated page)
 */
export function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const savedSpotCount = useAppStore((s) => s.savedSpotIds.length);
  const role = useRoleStore((s) => s.activeRole);
  const setRole = useRoleStore((s) => s.setRole);

  const referralRewardText = formatMoney(PROFILE_DEFAULTS.REFERRAL_REWARD_INR);
  const navigateTo = (path: string) => router.push(path as Href);

  const handleSwitchRole = (nextRole: (typeof SWITCHABLE_ROLES)[number]) => {
    if (nextRole === role) return;
    setRole(nextRole);
    router.replace(ROLE_LANDING_ROUTES[nextRole] as Href);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: theme.text }]}>
          {MESSAGES.profile.TITLE}
        </Text>

        {/* Top Identity & Rating Card */}
        <Card padded={false} style={[styles.identityCard, { shadowColor: theme.shadow }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.profile.EDIT_TITLE}
            onPress={() => navigateTo('/profile/edit')}
            style={({ pressed }) => [styles.profileRow, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.avatarRing,
                {
                  borderColor: theme.primary,
                  backgroundColor: theme.buttonSecondary,
                },
              ]}
            >
              {profile.avatarUri ? (
                <Image
                  source={{ uri: profile.avatarUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : (
                <User size={24} color={theme.text} />
              )}
            </View>

            <View style={styles.identityText}>
              <View style={styles.nameRow}>
                <Text numberOfLines={1} style={[styles.profileName, { color: theme.text }]}>
                  {profile.name}
                </Text>
                {profile.verified ? (
                  <BadgeCheck
                    size={18}
                    color={theme.success}
                    accessibilityLabel={MESSAGES.profile.VERIFIED_BADGE}
                  />
                ) : null}
              </View>
              <Text
                style={[styles.phoneText, TabularNums, { color: theme.textSecondary }]}
              >
                {profile.phone}
              </Text>
            </View>

            <ChevronRight size={20} color={theme.textSecondary} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.line }]} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.profile.MY_RATING_LABEL}
            onPress={() => navigateTo('/profile/rating')}
            style={({ pressed }) => [styles.ratingRow, pressed && styles.pressed]}
          >
            <View style={styles.ratingLeft}>
              <Star size={20} color={theme.star} fill={theme.star} />
              <Text style={[styles.ratingScore, TabularNums, { color: theme.text }]}>
                {profile.rating.toFixed(2)}
              </Text>
              <Text style={[styles.ratingLabel, { color: theme.text }]}>
                {MESSAGES.profile.MY_RATING_LABEL}
              </Text>
            </View>
            <ChevronRight size={20} color={theme.textSecondary} />
          </Pressable>
        </Card>

        {/* Primary Menu List */}
        <Card padded={false} style={styles.menuCard}>
          {role === ROLES.DRIVER ? (
            <ProfileMenuRow
              icon={<CalendarClock size={20} color={theme.textSecondary} />}
              title={MESSAGES.profile.MENU_BOOKINGS}
              onPress={() => router.push('/(driver)/bookings' as Href)}
            />
          ) : null}
          <ProfileMenuRow
            icon={<Heart size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.MENU_FAVOURITES}
            subtitle={MESSAGES.profile.SAVED_SPOTS_COUNT(savedSpotCount)}
            onPress={() => navigateTo('/profile/favourites')}
          />
          <ProfileMenuRow
            icon={<CreditCard size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.MENU_PAYMENTS}
            subtitle={MESSAGES.profile.MENU_PAYMENTS_SUBTITLE}
            onPress={() => navigateTo('/profile/payments')}
          />
          <ProfileMenuRow
            icon={<Gift size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.MENU_REFERRALS}
            subtitle={MESSAGES.profile.MENU_REFERRALS_SUBTITLE(referralRewardText)}
            onPress={() => navigateTo('/profile/referrals')}
          />
          <ProfileMenuRow
            icon={<CircleHelp size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.MENU_HELP}
            onPress={() => navigateTo('/profile/help')}
          />
          <ProfileMenuRow
            icon={<Settings size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.MENU_SETTINGS}
            showDivider={false}
            onPress={() => navigateTo('/profile/settings')}
          />
        </Card>

        {/* Role Switching Card (kept inline for now per product request) */}
        <Card style={styles.roleCard}>
          <View style={styles.roleHeader}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>
              {MESSAGES.profile.ROLE_SWITCH_TITLE}
            </Text>
            <Pill label={ROLE_NAMES[role]} tone="primary" />
          </View>
          <Text style={[styles.roleNote, { color: theme.textSecondary }]}>
            {MESSAGES.profile.ROLE_SWITCH_NOTE}
          </Text>
          <View style={styles.roleButtons}>
            {SWITCHABLE_ROLES.map((item) => (
              <AppButton
                key={item}
                label={ROLE_NAMES[item]}
                tone={role === item ? 'dark' : 'secondary'}
                onPress={() => handleSwitchRole(item)}
              />
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 120,
    gap: 16,
  },
  pageTitle: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  identityCard: {
    borderRadius: Radii.card,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
    overflow: 'hidden',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
  },
  avatarRing: {
    width: 52,
    height: 52,
    borderRadius: Radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
  },
  identityText: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    lineHeight: 22,
    flexShrink: 1,
  },
  phoneText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  ratingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingScore: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    lineHeight: 20,
  },
  ratingLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  menuCard: {
    borderRadius: Radii.card,
    overflow: 'hidden',
  },
  roleCard: {
    gap: 10,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  roleNote: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  roleButtons: {
    gap: 8,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.72,
  },
});
