import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShieldCheck, Star, User } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  PARKING_TYPES,
  RATING_DIRECTIONS,
  REVIEW_SORT_OPTIONS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  filterPublicProfileReviews,
  useHostPublicProfileQuery,
  useSpotReviewsQuery,
} from '@/modules/explore/hooks/useExplore';
import type { ReviewSortOption } from '@/types/TypesDomain';

type ReviewTab = 'taken' | 'given';

/** Sort selector choices backed by `REVIEW_SORT_OPTIONS` domain constants. */
const SORT_CHOICES: readonly { value: ReviewSortOption; label: string }[] = [
  { value: REVIEW_SORT_OPTIONS.RECENT, label: MESSAGES.explore.PUBLIC_PROFILE_SORT_RECENT },
  { value: REVIEW_SORT_OPTIONS.HIGHEST, label: MESSAGES.explore.PUBLIC_PROFILE_SORT_HIGHEST },
  { value: REVIEW_SORT_OPTIONS.LOWEST, label: MESSAGES.explore.PUBLIC_PROFILE_SORT_LOWEST },
];

/**
 * Formats an ISO review timestamp into a compact readable date string.
 * Falls back to the raw string if a mock or future backend format is non-ISO.
 */
function formatReviewDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Public Profile screen (`B11` / `C6` / `D5`) for Private Space Owners and Commercial Lots.
 * - Displays verified badge, bio, join date, reliability badges, and sortable ratings/reviews.
 * - Enforces PullOver's privacy policy (never displays phone numbers or Call buttons).
 * - Enforces the rating rule: `host` (owner) ratings display stars + tags only (no written comment);
 *   commercial lots display one-way facility reviews only (no `Ratings given` tab).
 */
export function PublicProfileScreen() {
  const { id, spotId, spotType } = useLocalSearchParams<{
    id: string;
    spotId?: string;
    spotType?: string;
  }>();
  const theme = useTheme();

  const isCommercial = spotType === PARKING_TYPES.COMMERCIAL;
  const [activeTab, setActiveTab] = useState<ReviewTab>('taken');
  const [sortBy, setSortBy] = useState<ReviewSortOption>(REVIEW_SORT_OPTIONS.RECENT);

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useHostPublicProfileQuery(id);

  const {
    data: reviewsResponse,
    isLoading: isReviewsLoading,
    isError: isReviewsError,
    refetch: refetchReviews,
  } = useSpotReviewsQuery({
    spotId: spotId ?? id,
    hostId: id,
    sort: sortBy,
  });

  const visibleReviews = useMemo(
    () => filterPublicProfileReviews(reviewsResponse?.items ?? [], isCommercial, activeTab),
    [reviewsResponse, isCommercial, activeTab],
  );

  const screenTitle = isCommercial
    ? MESSAGES.explore.PUBLIC_PROFILE_LOT_TITLE
    : MESSAGES.explore.PUBLIC_PROFILE_TITLE;

  if (isProfileLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={screenTitle} showBack />
          <Card style={styles.stateCard}>
            <ActivityIndicator size="small" color={theme.text} />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (isProfileError || !profile) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={screenTitle} showBack />
          <Card style={styles.stateCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.explore.PUBLIC_PROFILE_ERROR_TITLE}
            </Text>
            <AppButton
              label={MESSAGES.explore.RETRY_CTA}
              tone="secondary"
              onPress={() => void refetchProfile()}
              style={styles.retryBtn}
            />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title={screenTitle} showBack />

        {/* Profile Identity & Bio Card */}
        <Card style={styles.identityCard}>
          <View style={styles.identityTop}>
            <View style={[styles.avatar, { backgroundColor: theme.buttonSecondary }]}>
              <User size={28} color={theme.text} />
            </View>

            <View style={styles.identityCopy}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.text }]}>{profile.name}</Text>
                {profile.verified ? <ShieldCheck size={18} color={theme.success} /> : null}
              </View>
              <Text style={[styles.memberSince, { color: theme.textSecondary }]}>
                {MESSAGES.explore.PUBLIC_PROFILE_MEMBER_SINCE(profile.joinedAt)}
              </Text>
              <View style={styles.ratingSummaryRow}>
                <Star size={14} color={theme.star} fill={theme.star} />
                <Text style={[styles.ratingSummaryText, { color: theme.text }]}>
                  {profile.rating.toFixed(2)} ({profile.reviewsCount})
                </Text>
              </View>
            </View>
          </View>

          {profile.bio ? (
            <Text style={[styles.bio, { color: theme.textSecondary }]}>{profile.bio}</Text>
          ) : null}
        </Card>

        {/* Trust & Reliability Badges */}
        {profile.badges.length > 0 ? (
          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.explore.PUBLIC_PROFILE_TRUST_TITLE}
            </Text>
            <View style={styles.badgesWrap}>
              {profile.badges.map((badge) => (
                <Pill key={badge} label={badge} tone="good" />
              ))}
            </View>
          </Card>
        ) : null}

        {/* Ratings & Reviews Section */}
        <View style={styles.reviewsHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.explore.PUBLIC_PROFILE_REVIEWS_TITLE}
          </Text>
          <Text style={[styles.policyNote, { color: theme.textSecondary }]}>
            {isCommercial
              ? MESSAGES.explore.PUBLIC_PROFILE_LOT_ONE_WAY_NOTE
              : MESSAGES.explore.PUBLIC_PROFILE_OWNER_RATING_ONLY_NOTE}
          </Text>
        </View>

        {/* Two-way Ratings Taken vs Ratings Given tabs (Home hosts only) */}
        {!isCommercial ? (
          <View
            style={[
              styles.segmented,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            {(
              [
                { key: 'taken', label: MESSAGES.explore.PUBLIC_PROFILE_TAKEN_TAB },
                { key: 'given', label: MESSAGES.explore.PUBLIC_PROFILE_GIVEN_TAB },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.segmentBtn,
                    selected && { backgroundColor: theme.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: selected ? theme.onPrimary : theme.text },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Sort Chips (Newest / Highest / Lowest) */}
        <View style={styles.sortRow}>
          {SORT_CHOICES.map((option) => {
            const selected = sortBy === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSortBy(option.value)}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: selected ? theme.chipActiveBg : theme.surface,
                    borderColor: selected ? theme.chipActiveBg : theme.line,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    { color: selected ? theme.chipActiveText : theme.text },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Review Cards List */}
        {isReviewsLoading ? (
          <Card style={styles.stateCard}>
            <ActivityIndicator size="small" color={theme.text} />
          </Card>
        ) : isReviewsError ? (
          <Card style={styles.stateCard}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {MESSAGES.network.GENERIC_ERROR}
            </Text>
            <AppButton
              label={MESSAGES.explore.RETRY_CTA}
              tone="secondary"
              onPress={() => void refetchReviews()}
              style={styles.retryBtn}
            />
          </Card>
        ) : visibleReviews.length === 0 ? (
          <Card>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {MESSAGES.explore.PUBLIC_PROFILE_EMPTY_REVIEWS}
            </Text>
          </Card>
        ) : (
          <View style={styles.reviewsList}>
            {visibleReviews.map((review) => {
              // Enforce PullOver rule: Owner (`host`) entries show star score + tags ONLY.
              const isOwnerRatingOnly = review.targetType === RATING_DIRECTIONS.HOST;

              return (
                <Card key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewTopRow}>
                    <View>
                      <Text style={[styles.reviewAuthor, { color: theme.text }]}>
                        {review.authorName}
                      </Text>
                      <Text style={[styles.reviewMeta, { color: theme.textSecondary }]}>
                        {review.authorRole} · {formatReviewDate(review.createdAt)}
                      </Text>
                    </View>

                    <View style={[styles.scoreBadge, { backgroundColor: theme.buttonSecondary }]}>
                      <Star size={13} color={theme.star} fill={theme.star} />
                      <Text style={[styles.scoreText, { color: theme.text }]}>
                        {review.score.toFixed(1)}
                      </Text>
                    </View>
                  </View>

                  {!isOwnerRatingOnly && review.comment ? (
                    <Text style={[styles.reviewComment, { color: theme.text }]}>
                      {review.comment}
                    </Text>
                  ) : null}

                  {review.tags.length > 0 ? (
                    <View style={styles.tagsWrap}>
                      {review.tags.map((tag) => (
                        <Pill key={tag} label={tag} tone="soft" />
                      ))}
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 14,
  },
  stateCard: {
    alignItems: 'center',
    gap: 10,
  },
  retryBtn: {
    alignSelf: 'stretch',
  },
  identityCard: {
    gap: 12,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontFamily: Fonts.heading,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  memberSince: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  ratingSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  ratingSummaryText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  bio: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionCard: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reviewsHeader: {
    gap: 4,
    marginTop: 4,
  },
  policyNote: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sortChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  reviewsList: {
    gap: 10,
  },
  reviewCard: {
    gap: 10,
  },
  reviewTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  reviewAuthor: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  reviewMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  scoreText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  reviewComment: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
});
