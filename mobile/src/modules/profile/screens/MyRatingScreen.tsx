import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Award, Star } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  RATING_TABS,
  REVIEW_SORT_OPTIONS,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  filterAndSortUserRatings,
  shouldShowRatingComment,
} from '@/modules/profile/profileHelpers';
import { useAppStore } from '@/store/app.store';
import type { RatingTab, ReviewSortOption } from '@/types/TypesDomain';

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

/**
 * My Rating screen showing the user's aggregate score, 5-star distribution bars,
 * and sortable feedback from completed parking sessions.
 * Respects the product rule: written comments are never shown on `host` targets.
 */
export function MyRatingScreen() {
  const theme = useTheme();
  const profile = useAppStore((s) => s.profile);
  const ratings = useAppStore((s) => s.userRatings);
  const [activeTab, setActiveTab] = useState<RatingTab>(RATING_TABS.TAKEN);
  const [sortBy, setSortBy] = useState<ReviewSortOption>(REVIEW_SORT_OPTIONS.RECENT);

  const takenRatings = useMemo(
    () => filterAndSortUserRatings(ratings, RATING_TABS.TAKEN, REVIEW_SORT_OPTIONS.RECENT),
    [ratings],
  );

  const sortedRatings = useMemo(
    () => filterAndSortUserRatings(ratings, activeTab, sortBy),
    [ratings, activeTab, sortBy],
  );

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const item of takenRatings) {
      const bucket = Math.min(5, Math.max(1, Math.round(item.rating)));
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    return counts;
  }, [takenRatings]);

  const sortOptions: { key: ReviewSortOption; label: string }[] = [
    { key: REVIEW_SORT_OPTIONS.RECENT, label: MESSAGES.profile.RATING_SORT_RECENT },
    { key: REVIEW_SORT_OPTIONS.HIGHEST, label: MESSAGES.profile.RATING_SORT_HIGHEST },
    { key: REVIEW_SORT_OPTIONS.LOWEST, label: MESSAGES.profile.RATING_SORT_LOWEST },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.RATING_TITLE}
          subtitle={MESSAGES.profile.RATING_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Score Card */}
        <Card style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.scoreBlock}>
              <Text style={[styles.bigScore, TabularNums, { color: theme.text }]}>
                {profile.rating.toFixed(2)}
              </Text>
              <View style={styles.starsRow}>
                {STAR_LEVELS.slice()
                  .reverse()
                  .map((idx) => (
                    <Star
                      key={idx}
                      size={16}
                      color={theme.star}
                      fill={idx <= Math.round(profile.rating) ? theme.star : 'transparent'}
                    />
                  ))}
              </View>
              <Text style={[styles.totalText, { color: theme.textSecondary }]}>
                {MESSAGES.profile.RATING_TOTAL_REVIEWS(profile.totalRatings)}
              </Text>
            </View>

            <Pill
              label={MESSAGES.profile.RATING_RELIABLE_PILL}
              tone="primary"
              icon={<Award size={14} color={theme.onPrimary} />}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.line }]} />

          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.RATING_BREAKDOWN_TITLE}
          </Text>

          <View style={styles.breakdownList}>
            {STAR_LEVELS.map((star) => {
              const count = starCounts[star] ?? 0;
              const ratio = takenRatings.length > 0 ? count / takenRatings.length : 0;
              return (
                <View key={star} style={styles.breakdownRow}>
                  <Text style={[styles.starLabel, TabularNums, { color: theme.text }]}>
                    {star}★
                  </Text>
                  <View
                    style={[styles.barTrack, { backgroundColor: theme.buttonSecondary }]}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${Math.round(ratio * 100)}%`,
                          backgroundColor: theme.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.countLabel,
                      TabularNums,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Ratings Taken vs Ratings Given Segmented Control */}
        <View style={[styles.segmentTrack, { backgroundColor: theme.buttonSecondary }]}>
          {(
            [
              { key: RATING_TABS.TAKEN, label: MESSAGES.profile.RATING_TAB_TAKEN },
              { key: RATING_TABS.GIVEN, label: MESSAGES.profile.RATING_TAB_GIVEN },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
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

        {/* Sort Chips */}
        <View style={styles.feedbackHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {activeTab === RATING_TABS.TAKEN
              ? MESSAGES.profile.RATING_FEEDBACK_TITLE
              : MESSAGES.profile.RATING_TOTAL_GIVEN(sortedRatings.length)}
          </Text>
          <View style={styles.sortRow}>
            {sortOptions.map((option) => {
              const active = sortBy === option.key;
              return (
                <Pressable
                  key={option.key}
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
        </View>

        {/* Feedback List */}
        {sortedRatings.length === 0 ? (
          <Card>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {activeTab === RATING_TABS.TAKEN
                ? MESSAGES.profile.RATING_EMPTY
                : MESSAGES.profile.RATING_EMPTY_GIVEN}
            </Text>
          </Card>
        ) : (
          sortedRatings.map((item) => (
            <Card key={item.id} style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <View style={styles.reviewerBlock}>
                  <Text style={[styles.reviewerName, { color: theme.text }]}>
                    {item.reviewerName}
                  </Text>
                  <Text style={[styles.spotMeta, { color: theme.textSecondary }]}>
                    {item.spotName} · {item.date}
                  </Text>
                </View>
                <View style={[styles.starPill, { backgroundColor: theme.warningBg }]}>
                  <Star size={13} color={theme.star} fill={theme.star} />
                  <Text style={[styles.starPillText, TabularNums, { color: theme.warningText }]}>
                    {item.rating.toFixed(1)}
                  </Text>
                </View>
              </View>

              {item.tags.length > 0 ? (
                <View style={styles.tagsWrap}>
                  {item.tags.map((tag) => (
                    <Pill key={tag} label={tag} tone="soft" />
                  ))}
                </View>
              ) : null}

              {shouldShowRatingComment(item.targetType, item.comment) ? (
                <Text style={[styles.commentText, { color: theme.text }]}>
                  {item.comment}
                </Text>
              ) : null}
            </Card>
          ))
        )}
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
  heroCard: {
    gap: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  scoreBlock: {
    gap: 4,
  },
  bigScore: {
    fontFamily: Fonts.heading,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  totalText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  breakdownList: {
    gap: 8,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  starLabel: {
    width: 26,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  countLabel: {
    width: 22,
    textAlign: 'right',
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  feedbackHeader: {
    gap: 10,
    marginTop: 4,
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
  sortRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  sortChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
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
  spotMeta: {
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
