import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import {
  BadgeCheck,
  Banknote,
  BarChart3,
  ChevronRight,
  CircleHelp,
  Clock,
  ExternalLink,
  FileText,
  Home,
  Inbox,
  ReceiptText,
  Settings,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import {
  PERSONAL_SWITCHABLE_ROLES,
  ROLE_LANDING_ROUTES,
  ROLE_NAMES,
} from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, VERIFICATION_STATUS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { ProfileMenuRow } from '@/modules/profile/components/ProfileMenuRow';
import {
  getReliabilityBadgeInfo,
  getVerificationStatusInfo,
} from '@/modules/profile/profileHelpers';
import { authService } from '@/services/auth.service';
import { useAppStore } from '@/store/app.store';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

/**
 * Dedicated Profile tab for the Private Space Owner (`homeowner`) workspace:
 * - Identity, Bio, Verified badge, and quick Edit entry
 * - Host Trust & Reliability badges (rating, response speed, cancellation reliability, acceptance rate)
 * - Direct "Preview Public Profile" CTA (`C6` -> `/host/me`)
 * - 100% Cash-at-Spot / Free Hosting policy notice (no driver card/UPI or favourites clutter)
 * - Host operations shortcuts (Incoming Requests, My Space, Parking Log, Ratings, Gov ID, Terms, Help, Settings)
 * - Personal-scope role switcher preserving strict Personal vs Commercial credential isolation
 */
export function HomeProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const role = useRoleStore((s) => s.activeRole);
  const setRole = useRoleStore((s) => s.setRole);
  const accountScope = useAuthStore((s) => s.accountScope);

  const isCommercialSession = accountScope === ACCOUNT_SCOPES.COMMERCIAL;
  const reliability = getReliabilityBadgeInfo(profile.cancellationReliability);
  const verification = getVerificationStatusInfo(profile);

  const navigateTo = (path: string) => router.push(path as Href);

  /** Switches freely between Driver and Private Space Owner within a Personal session. */
  const handleSwitchPersonalRole = (nextRole: (typeof PERSONAL_SWITCHABLE_ROLES)[number]) => {
    if (nextRole === role || isCommercialSession) return;
    setRole(nextRole);
    router.replace(ROLE_LANDING_ROUTES[nextRole] as Href);
  };

  /**
   * Cross-portal switch: signs out and opens Commercial Partner Login
   * so Personal and Commercial credentials remain strictly isolated.
   */
  const handleSwitchPortalLogin = async () => {
    await authService.logout();
    router.replace('/onboarding/commercial-login' as Href);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerBlock}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>
            {MESSAGES.profile.HOST_PROFILE_TITLE}
          </Text>
          <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
            {MESSAGES.profile.HOST_PROFILE_SUBTITLE}
          </Text>
        </View>

        {/* Identity, Bio & Rating Card */}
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
                {verification.status === VERIFICATION_STATUS.VERIFIED ? (
                  <BadgeCheck
                    size={18}
                    color={theme.success}
                    accessibilityLabel={MESSAGES.profile.VERIFIED_BADGE}
                  />
                ) : null}
              </View>
              <Text style={[styles.phoneText, TabularNums, { color: theme.textSecondary }]}>
                {profile.phone}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.bioText, { color: theme.textSecondary }]}
              >
                {profile.bio?.trim()
                  ? profile.bio
                  : MESSAGES.profile.HOST_PROFILE_BIO_ADD_PROMPT}
              </Text>
            </View>

            <ChevronRight size={20} color={theme.textSecondary} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.line }]} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.profile.HOST_PROFILE_MENU_RATINGS}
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

        {/* Host Trust & Reliability Card */}
        <Card style={styles.trustCard}>
          <View style={styles.trustHeader}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>
              {MESSAGES.profile.HOST_PROFILE_TRUST_TITLE}
            </Text>
            <Pill label={verification.label} tone={verification.tone} />
          </View>

          <View style={styles.badgeWrap}>
            <Pill label={reliability.label} tone={reliability.tone} />
            {profile.responseSpeedLabel ? (
              <Pill
                label={profile.responseSpeedLabel}
                tone="soft"
                icon={<Clock size={12} color={theme.textSecondary} />}
              />
            ) : null}
            {typeof profile.acceptanceRate === 'number' ? (
              <Pill
                label={MESSAGES.profile.HOST_PROFILE_ACCEPTANCE_LABEL(profile.acceptanceRate)}
                tone="primary"
              />
            ) : null}
          </View>

          <View style={styles.trustActions}>
            <View style={styles.flexAction}>
              <AppButton
                label={MESSAGES.profile.HOST_PROFILE_PREVIEW_PUBLIC_CTA}
                tone="secondary"
                icon={<ExternalLink size={16} color={theme.text} />}
                onPress={() => navigateTo('/host/me')}
              />
            </View>
            {verification.status !== VERIFICATION_STATUS.VERIFIED ? (
              <View style={styles.flexAction}>
                <AppButton
                  label={MESSAGES.profile.HOST_PROFILE_VERIFY_CTA}
                  tone="primary"
                  icon={<ShieldCheck size={16} color={theme.onPrimary} />}
                  onPress={() => navigateTo('/profile/verify')}
                />
              </View>
            ) : null}
          </View>
        </Card>

        {/* Cash-Only Free Hosting Notice */}
        <Card
          style={[
            styles.cashCard,
            { backgroundColor: theme.successBg, borderColor: theme.successBorder },
          ]}
        >
          <View style={styles.cashRow}>
            <View style={[styles.cashIconBox, { backgroundColor: theme.surface }]}>
              <Banknote size={20} color={theme.successDark} />
            </View>
            <View style={styles.cashTextBlock}>
              <Text style={[styles.cashTitle, { color: theme.successDark }]}>
                {MESSAGES.profile.HOST_PROFILE_CASH_TITLE}
              </Text>
              <Text style={[styles.cashBody, { color: theme.text }]}>
                {MESSAGES.profile.HOST_PROFILE_CASH_BODY}
              </Text>
            </View>
          </View>
        </Card>

        {/* Private Space Owner Menu */}
        <Card padded={false} style={styles.menuCard}>
          <ProfileMenuRow
            icon={<Inbox size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_REQUESTS}
            subtitle={MESSAGES.profile.HOST_PROFILE_MENU_REQUESTS_SUB}
            onPress={() => navigateTo('/(homeowner)/incoming-requests')}
          />
          <ProfileMenuRow
            icon={<Home size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_SPACE}
            subtitle={MESSAGES.profile.HOST_PROFILE_MENU_SPACE_SUB}
            onPress={() => navigateTo('/(homeowner)/space')}
          />
          <ProfileMenuRow
            icon={<ReceiptText size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_LOG}
            subtitle={MESSAGES.profile.HOST_PROFILE_MENU_LOG_SUB}
            onPress={() => navigateTo('/(homeowner)/home-log')}
          />
          {/* Opens the Private Space Owner's monthly & weekly occupancy/earnings analytics */}
          <ProfileMenuRow
            icon={<BarChart3 size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_ANALYTICS}
            subtitle={MESSAGES.profile.HOST_PROFILE_MENU_ANALYTICS_SUB}
            onPress={() => navigateTo('/(homeowner)/analytics')}
          />
          <ProfileMenuRow
            icon={<Star size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_RATINGS}
            subtitle={MESSAGES.profile.RATING_TOTAL_REVIEWS(profile.totalRatings)}
            onPress={() => navigateTo('/profile/rating')}
          />
          <ProfileMenuRow
            icon={<ShieldCheck size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_VERIFY}
            subtitle={verification.label}
            onPress={() => navigateTo('/profile/verify')}
          />
          <ProfileMenuRow
            icon={<FileText size={20} color={theme.textSecondary} />}
            title={MESSAGES.profile.HOST_PROFILE_MENU_TERMS}
            onPress={() => navigateTo('/profile/terms')}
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

        {/* Role Switching Card — preserves Personal vs Commercial credential isolation */}
        <Card style={styles.roleCard}>
          <View style={styles.roleHeader}>
            <Text style={[styles.sectionLabel, { color: theme.text }]}>
              {MESSAGES.profile.ROLE_SWITCH_TITLE}
            </Text>
            <Pill label={ROLE_NAMES[role]} tone="primary" />
          </View>
          <Text style={[styles.roleNote, { color: theme.textSecondary }]}>
            {MESSAGES.navigation.PERSONAL_SCOPE_NOTE}
          </Text>
          <View style={styles.roleButtons}>
            {PERSONAL_SWITCHABLE_ROLES.map((item) => (
              <AppButton
                key={item}
                label={ROLE_NAMES[item]}
                tone={role === item ? 'dark' : 'secondary'}
                onPress={() => handleSwitchPersonalRole(item)}
              />
            ))}
            <AppButton
              label={MESSAGES.navigation.SWITCH_TO_COMMERCIAL_LOGIN_CTA}
              tone="secondary"
              onPress={() => void handleSwitchPortalLogin()}
            />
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
  headerBlock: {
    gap: 2,
  },
  pageTitle: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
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
    width: 54,
    height: 54,
    borderRadius: Radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 50,
    height: 50,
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
    fontSize: 13,
    lineHeight: 18,
  },
  bioText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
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
    minHeight: 48,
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
  trustCard: {
    gap: 12,
  },
  trustHeader: {
    flexDirection: 'row',
    // Wrap verification status pill cleanly inside the card on narrower screens.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trustActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  flexAction: {
    flex: 1,
  },
  cashCard: {
    borderWidth: 1,
  },
  cashRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cashIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cashTextBlock: {
    flex: 1,
    gap: 4,
  },
  cashTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 14,
  },
  cashBody: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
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
    // Wrap long role pills (e.g. "Private Space Owner") so they stay inside the card box.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    // Let section headings shrink instead of pushing the adjacent pill past the right border.
    flexShrink: 1,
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
