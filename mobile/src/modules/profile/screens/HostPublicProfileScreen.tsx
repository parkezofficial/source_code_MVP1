import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  Clock,
  Home,
  Phone,
  Star,
  User,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  RATING_TABS,
  REVIEW_SORT_OPTIONS,
  ROLES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  useHostPublicProfileQuery,
  useHostPublicReviewsQuery,
} from '@/modules/profile/hooks/useHostPublicProfile';
import {
  getReliabilityBadgeInfo,
  shouldShowRatingComment,
} from '@/modules/profile/profileHelpers';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';
import type { RatingTab, ReviewSortOption } from '@/types/TypesDomain';
import { telHref } from '@/utils/formatters';

interface HostPublicProfileScreenProps {
  hostId: string;
}

/**
 * Private Space Owner Public Profile (`C6`):
 * - Visible to drivers before booking (and previewable by the owner via `/host/me`)
 * - Surfaces Verified badge, Small Bio, upfront Phone + Call CTA, response speed,
 *   and BlaBlaCar-style cancellation reliability badge
 * - Displays sortable Ratings Taken vs. Ratings Given while strictly hiding written comments
 *   on `RATING_DIRECTIONS.HOST` entries (stars & tags only)
 */
export function HostPublicProfileScreen({ hostId }: HostPublicProfileScreenProps) {
  const theme = useTheme();
  const localProfile = useAppStore((s) => s.profile);
  const activeRole = useRoleStore((s) => s.activeRole);
  const isSelfPreview = hostId === 'me';

  // Drivers viewing a host listing may ONLY view feedback received by the owner (`TAKEN`),
  // never the feedback the owner gave to other drivers (`GIVEN`).
  const canViewGivenRatings = isSelfPreview && activeRole !== ROLES.DRIVER;
  const [activeTab, setActiveTab] = useState<RatingTab>(RATING_TABS.TAKEN);
  const [sortBy, setSortBy] = useState<ReviewSortOption>(REVIEW_SORT_OPTIONS.RECENT);
  const effectiveTab: RatingTab = canViewGivenRatings ? activeTab : RATING_TABS.TAKEN;

  const profileQuery = useHostPublicProfileQuery(hostId);
  const reviewsQuery = useHostPublicReviewsQuery(hostId, effectiveTab, sortBy);

  const hostData = profileQuery.data;
  const displayName = isSelfPreview ? localProfile.name : hostData?.name ?? '';
  const displayPhone = isSelfPreview ? localProfile.phone : hostData?.phone;
  const displayBio = isSelfPreview ? localProfile.bio : hostData?.bio;
  const displayVerified = isSelfPreview ? localProfile.verified : Boolean(hostData?.verified);
  const reliability = getReliabilityBadgeInfo(
    isSelfPreview ? localProfile.cancellationReliability : hostData?.cancellationReliability,
  );

  const sortOptions: { key: ReviewSortOption; label: string }[] = [
    { key: REVIEW_SORT_OPTIONS.RECENT, label: MESSAGES.profile.RATING_SORT_RECENT },
    { key: REVIEW_SORT_OPTIONS.HIGHEST, label: MESSAGES.profile.RATING_SORT_HIGHEST },
    { key: REVIEW_SORT_OPTIONS.LOWEST, label: MESSAGES.profile.RATING_SORT_LOWEST },
  ];

  const handleCallHost = () => {
    if (!displayPhone) return;
    void Linking.openURL(telHref(displayPhone));
  };

  const handleRefresh = () => {
    void profileQuery.refetch();
    void reviewsQuery.refetch();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.HOST_PUBLIC_TITLE}
          subtitle={MESSAGES.profile.HOST_PUBLIC_SUBTITLE}
          showBack
        />
      </View>

      {profileQuery.isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>
            {MESSAGES.profile.HOST_PUBLIC_LOADING}
          </Text>
        </View>
      ) : profileQuery.isError || !hostData ? (
        <View style={styles.centerState}>
          <Card style={styles.errorCard}>
            <Text style={[styles.errorTitle, { color: theme.text }]}>
              {MESSAGES.profile.HOST_PUBLIC_LOAD_ERROR}
            </Text>
            <AppButton
              label={MESSAGES.homeowner.RETRY_CTA}
              onPress={() => void profileQuery.refetch()}
            />
          </Card>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={profileQuery.isRefetching || reviewsQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={theme.primary}
            />
          }
        >
          {/* Identity, Bio & Badges Hero Card */}
          <Card style={styles.heroCard}>
            <View style={styles.heroRow}>
              <View
                style={[
                  styles.avatarCircle,
                  {
                    borderColor: theme.primary,
                    backgroundColor: theme.buttonSecondary,
                  },
                ]}
              >
                <User size={28} color={theme.text} />
              </View>

              <View style={styles.heroMeta}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={[styles.hostName, { color: theme.text }]}>
                    {displayName}
                  </Text>
                  {displayVerified ? (
                    <BadgeCheck
                      size={18}
                      color={theme.success}
                      accessibilityLabel={MESSAGES.profile.VERIFIED_BADGE}
                    />
                  ) : null}
                </View>

                <Text style={[styles.memberSince, { color: theme.textSecondary }]}>
                  {MESSAGES.profile.HOST_PUBLIC_MEMBER_SINCE(hostData.joinedAt)}
                  {typeof hostData.totalHostedStays === 'number'
                    ? ` · ${MESSAGES.profile.HOST_PUBLIC_HOSTED_STAYS(hostData.totalHostedStays)}`
                    : ''}
                </Text>

                <View style={styles.ratingInline}>
                  <Star size={15} color={theme.star} fill={theme.star} />
                  <Text style={[styles.ratingValue, TabularNums, { color: theme.text }]}>
                    {hostData.rating.toFixed(2)}
                  </Text>
                  <Text style={[styles.ratingCount, { color: theme.textSecondary }]}>
                    ({hostData.reviewsCount})
                  </Text>
                </View>
              </View>
            </View>

            <Text style={[styles.bioText, { color: theme.text }]}>
              {displayBio?.trim() ? displayBio : MESSAGES.profile.HOST_PUBLIC_BIO_EMPTY}
            </Text>

            <View style={styles.badgesWrap}>
              <Pill label={reliability.label} tone={reliability.tone} />
              {hostData.responseSpeedLabel ? (
                <Pill
                  label={hostData.responseSpeedLabel}
                  tone="soft"
                  icon={<Clock size={12} color={theme.textSecondary} />}
                />
              ) : null}
              {hostData.badges.map((badge) => (
                <Pill key={badge} label={badge} tone="soft" />
              ))}
            </View>
          </Card>

          {/* Upfront Phone & Direct Call Card (visible before booking) */}
          {displayPhone ? (
            <Card style={styles.phoneCard}>
              <View style={styles.phoneRow}>
                <View style={styles.phoneInfo}>
                  <Text style={[styles.phoneNumber, TabularNums, { color: theme.text }]}>
                    {displayPhone}
                  </Text>
                  <Text style={[styles.phoneHelper, { color: theme.textSecondary }]}>
                    {MESSAGES.profile.HOST_PUBLIC_PHONE_HELPER}
                  </Text>
                </View>
                <AppButton
                  label={MESSAGES.profile.HOST_PUBLIC_CALL_CTA}
                  tone="primary"
                  icon={<Phone size={15} color={theme.onPrimary} />}
                  onPress={handleCallHost}
                />
              </View>
            </Card>
          ) : null}

          {/* Listed Space Summary */}
          {hostData.spotName ? (
            <Card style={styles.spotCard}>
              <View style={styles.spotRow}>
                <View style={[styles.spotIconBox, { backgroundColor: theme.buttonSecondary }]}>
                  <Home size={18} color={theme.text} />
                </View>
                <View style={styles.spotText}>
                  <Text style={[styles.spotLabel, { color: theme.textSecondary }]}>
                    {MESSAGES.profile.HOST_PUBLIC_LISTING_LABEL}
                  </Text>
                  <Text style={[styles.spotName, { color: theme.text }]}>
                    {hostData.spotName}
                  </Text>
                  {hostData.spotArea ? (
                    <Text style={[styles.spotArea, { color: theme.textSecondary }]}>
                      {hostData.spotArea}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Card>
          ) : null}

          {/* Ratings Taken vs Ratings Given tabs — hidden from drivers checking a listing */}
          {canViewGivenRatings ? (
            <View style={[styles.segmentTrack, { backgroundColor: theme.buttonSecondary }]}>
              {(
                [
                  { key: RATING_TABS.TAKEN, label: MESSAGES.profile.RATING_TAB_TAKEN },
                  { key: RATING_TABS.GIVEN, label: MESSAGES.profile.RATING_TAB_GIVEN },
                ] as const
              ).map((tab) => {
                const active = effectiveTab === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setActiveTab(tab.key)}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: theme.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? theme.onPrimary : theme.textSecondary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {effectiveTab === RATING_TABS.TAKEN ? (
            <Text style={[styles.hostOnlyNote, { color: theme.textSecondary }]}>
              {MESSAGES.profile.RATING_HOST_ONLY_NOTE}
            </Text>
          ) : null}

          {/* Sort Chips */}
          <View style={styles.sortRow}>
            {sortOptions.map((option) => {
              const active = sortBy === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSortBy(option.key)}
                  style={[
                    styles.sortChip,
                    {
                      backgroundColor: active ? theme.chipActiveBg : theme.surface,
                      borderColor: active ? theme.chipActiveBg : theme.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.sortChipText,
                      { color: active ? theme.chipActiveText : theme.textSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Reviews List */}
          {reviewsQuery.isLoading ? (
            <Card style={styles.loadingReviews}>
              <ActivityIndicator size="small" color={theme.primary} />
            </Card>
          ) : reviewsQuery.isError ? (
            <Card style={styles.errorCard}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {MESSAGES.profile.HOST_PUBLIC_LOAD_ERROR}
              </Text>
              <AppButton
                label={MESSAGES.homeowner.RETRY_CTA}
                tone="secondary"
                onPress={() => void reviewsQuery.refetch()}
              />
            </Card>
          ) : (reviewsQuery.data?.items.length ?? 0) === 0 ? (
            <Card>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {MESSAGES.profile.HOST_PUBLIC_REVIEWS_EMPTY}
              </Text>
            </Card>
          ) : (
            reviewsQuery.data?.items.map((review) => (
              <Card key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewTop}>
                  <View style={styles.reviewerBlock}>
                    <Text style={[styles.reviewerName, { color: theme.text }]}>
                      {review.authorName}
                    </Text>
                    <Text style={[styles.reviewMeta, { color: theme.textSecondary }]}>
                      {review.authorRole} · {review.createdAt}
                    </Text>
                  </View>
                  <View style={[styles.starPill, { backgroundColor: theme.warningBg }]}>
                    <Star size={13} color={theme.star} fill={theme.star} />
                    <Text
                      style={[styles.starPillText, TabularNums, { color: theme.warningText }]}
                    >
                      {review.score.toFixed(1)}
                    </Text>
                  </View>
                </View>

                {review.tags.length > 0 ? (
                  <View style={styles.tagsWrap}>
                    {review.tags.map((tag) => (
                      <Pill key={tag} label={tag} tone="soft" />
                    ))}
                  </View>
                ) : null}

                {shouldShowRatingComment(review.targetType, review.comment) ? (
                  <Text style={[styles.commentText, { color: theme.text }]}>
                    {review.comment}
                  </Text>
                ) : null}
              </Card>
            ))
          )}
        </ScrollView>
      )}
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
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  stateText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  errorCard: {
    width: '100%',
    gap: 12,
  },
  errorTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 14,
  },
  heroCard: {
    gap: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: Radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMeta: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hostName: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    flexShrink: 1,
  },
  memberSince: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingValue: {
    fontFamily: Fonts.heading,
    fontSize: 14,
  },
  ratingCount: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  bioText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  phoneCard: {
    gap: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  phoneInfo: {
    flex: 1,
    gap: 2,
  },
  phoneNumber: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  phoneHelper: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  spotCard: {
    gap: 8,
  },
  spotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spotIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotText: {
    flex: 1,
    gap: 2,
  },
  spotLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  spotName: {
    fontFamily: Fonts.headingMedium,
    fontSize: 14,
  },
  spotArea: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.sm,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  hostOnlyNote: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: -6,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sortChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  sortChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  loadingReviews: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  reviewCard: {
    gap: 10,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  reviewerBlock: {
    flex: 1,
    gap: 2,
  },
  reviewerName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  reviewMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  starPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  commentText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
