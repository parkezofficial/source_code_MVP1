import { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Copy, Gift, Share2, Users } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PROFILE_DEFAULTS, REFERRAL_STATUS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { calculateTotalReferralEarnings } from '@/modules/profile/profileHelpers';
import { useAppStore } from '@/store/app.store';
import { formatMoney } from '@/utils/formatters';

/**
 * Refer and Earn screen displaying the user's unique referral code, share sheet
 * trigger, reward summary, 3-step explainer, and referral activity history.
 */
export function ReferralsScreen() {
  const theme = useTheme();
  const profile = useAppStore((s) => s.profile);
  const referrals = useAppStore((s) => s.referrals);
  const [copied, setCopied] = useState(false);

  const rewardText = formatMoney(PROFILE_DEFAULTS.REFERRAL_REWARD_INR);
  const totalEarned = calculateTotalReferralEarnings(referrals);

  const handleCopyCode = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: MESSAGES.profile.REFERRALS_SHARE_MESSAGE(profile.referralCode, rewardText),
      });
    } catch {
      // User dismissed share sheet or platform canceled share.
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.REFERRALS_TITLE}
          subtitle={MESSAGES.profile.REFERRALS_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Banner */}
        <Card
          style={[
            styles.heroCard,
            { backgroundColor: theme.darkCard, borderColor: theme.darkCard },
          ]}
        >
          <View style={[styles.heroIconWrap, { backgroundColor: theme.primary }]}>
            <Gift size={24} color={theme.onPrimary} />
          </View>
          <Text style={[styles.heroTitle, { color: theme.onDark }]}>
            {MESSAGES.profile.REFERRALS_HERO_TITLE(rewardText)}
          </Text>
          <Text style={[styles.heroBody, { color: theme.onDarkMuted }]}>
            {MESSAGES.profile.REFERRALS_HERO_BODY}
          </Text>

          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {MESSAGES.profile.REFERRALS_TOTAL_EARNED}
              </Text>
              <Text style={[styles.statValue, TabularNums, { color: theme.text }]}>
                {formatMoney(totalEarned)}
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.backgroundElement }]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {MESSAGES.profile.REFERRALS_FRIENDS_JOINED}
              </Text>
              <Text style={[styles.statValue, TabularNums, { color: theme.text }]}>
                {referrals.length}
              </Text>
            </View>
          </View>
        </Card>

        {/* Referral Code Card */}
        <Card style={styles.codeCard}>
          <Text style={[styles.codeLabel, { color: theme.textSecondary }]}>
            {MESSAGES.profile.REFERRALS_CODE_LABEL}
          </Text>
          <View
            style={[
              styles.codeBox,
              {
                backgroundColor: theme.background,
                borderColor: theme.primary,
              },
            ]}
          >
            <Text style={[styles.codeValue, { color: theme.text }]}>
              {profile.referralCode}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <AppButton
              label={
                copied
                  ? MESSAGES.profile.REFERRALS_COPIED_CTA
                  : MESSAGES.profile.REFERRALS_COPY_CTA
              }
              tone="secondary"
              icon={
                copied ? (
                  <Check size={16} color={theme.success} />
                ) : (
                  <Copy size={16} color={theme.text} />
                )
              }
              onPress={handleCopyCode}
              style={styles.actionBtn}
            />
            <AppButton
              label={MESSAGES.profile.REFERRALS_SHARE_CTA}
              tone="primary"
              icon={<Share2 size={16} color={theme.onPrimary} />}
              onPress={handleShare}
              style={styles.actionBtn}
            />
          </View>
        </Card>

        {/* How It Works */}
        <Card style={styles.howCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.REFERRALS_HOW_TITLE}
          </Text>
          {[
            MESSAGES.profile.REFERRALS_STEP_1,
            MESSAGES.profile.REFERRALS_STEP_2,
            MESSAGES.profile.REFERRALS_STEP_3(rewardText),
          ].map((stepText, index) => (
            <View key={stepText} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: theme.primary }]}>
                <Text style={[styles.stepNumber, { color: theme.onPrimary }]}>
                  {index + 1}
                </Text>
              </View>
              <Text style={[styles.stepText, { color: theme.text }]}>{stepText}</Text>
            </View>
          ))}
        </Card>

        {/* Referral History */}
        <View style={styles.historySection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.REFERRALS_HISTORY_TITLE}
          </Text>
          <Card padded={false}>
            {referrals.map((item, idx) => {
              const isDone = item.status === REFERRAL_STATUS.COMPLETED;
              return (
                <View
                  key={item.id}
                  style={[
                    styles.historyRow,
                    idx < referrals.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.line,
                    },
                  ]}
                >
                  <View style={[styles.historyIcon, { backgroundColor: theme.buttonSecondary }]}>
                    <Users size={16} color={theme.text} />
                  </View>
                  <View style={styles.historyInfo}>
                    <Text style={[styles.historyName, { color: theme.text }]}>
                      {item.inviteeName}
                    </Text>
                    <Text style={[styles.historyDate, { color: theme.textSecondary }]}>
                      {item.date}
                    </Text>
                  </View>
                  <Pill
                    label={
                      isDone
                        ? `+${formatMoney(item.rewardAmount)}`
                        : MESSAGES.profile.REFERRALS_STATUS_PENDING
                    }
                    tone={isDone ? 'good' : 'warning'}
                  />
                </View>
              );
            })}
          </Card>
        </View>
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
  heroCard: {
    gap: 10,
  },
  heroIconWrap: {
    width: 46,
    height: 46,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  heroBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  statBox: {
    flex: 1,
    borderRadius: Radii.sm,
    padding: 12,
    gap: 4,
  },
  statLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  statValue: {
    fontFamily: Fonts.heading,
    fontSize: 20,
  },
  codeCard: {
    gap: 12,
  },
  codeLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  codeBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
    paddingVertical: 14,
    alignItems: 'center',
  },
  codeValue: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    letterSpacing: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
  },
  howCard: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumber: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  historySection: {
    gap: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
    gap: 2,
  },
  historyName: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  historyDate: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
});
