import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Heart, MapPin, Star } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PARKING_TYPES, SPOT_AVAILABILITY } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app.store';
import { formatMoney } from '@/utils/formatters';

/**
 * My Favourites screen displaying all spots saved by the user in `useAppStore.savedSpotIds`.
 * Allows quick un-saving or opening the spot details screen directly.
 */
export function FavouritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const spots = useAppStore((s) => s.spots);
  const savedSpotIds = useAppStore((s) => s.savedSpotIds);
  const toggleSavedSpot = useAppStore((s) => s.toggleSavedSpot);

  const favouriteSpots = useMemo(
    () => spots.filter((spot) => savedSpotIds.includes(spot.id)),
    [spots, savedSpotIds],
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.FAVOURITES_TITLE}
          subtitle={MESSAGES.profile.FAVOURITES_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {favouriteSpots.length === 0 ? (
          <Card style={styles.emptyCard}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.buttonSecondary }]}>
              <Heart size={28} color={theme.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {MESSAGES.profile.FAVOURITES_EMPTY_TITLE}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              {MESSAGES.profile.FAVOURITES_EMPTY_BODY}
            </Text>
            <AppButton
              label={MESSAGES.profile.FAVOURITES_EXPLORE_CTA}
              onPress={() => router.push('/(driver)/explore' as Href)}
              style={styles.emptyCta}
            />
          </Card>
        ) : (
          favouriteSpots.map((spot) => {
            const isHome = spot.type === PARKING_TYPES.HOME;
            const isEmpty = spot.availability === SPOT_AVAILABILITY.EMPTY;

            return (
              <Pressable
                key={spot.id}
                onPress={() => router.push(`/spot/${spot.id}`)}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <Card style={styles.spotCard}>
                  <View style={styles.topRow}>
                    <View style={styles.pillsRow}>
                      <Pill
                        label={
                          isHome
                            ? MESSAGES.explore.HOME_DRIVEWAY_LABEL
                            : MESSAGES.explore.COMMERCIAL_LOT_LABEL
                        }
                        tone={isHome ? 'primary' : 'blue'}
                      />
                      <Pill
                        label={isEmpty ? 'Available' : 'Occupied'}
                        tone={isEmpty ? 'good' : 'warning'}
                      />
                    </View>

                    <Pressable
                      accessibilityLabel={`Remove ${spot.name} from favourites`}
                      onPress={() => toggleSavedSpot(spot.id)}
                      hitSlop={10}
                      style={({ pressed }) => [
                        styles.heartBtn,
                        { backgroundColor: theme.dangerBg },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Heart size={18} color={theme.danger} fill={theme.danger} />
                    </Pressable>
                  </View>

                  <Text style={[styles.spotName, { color: theme.text }]}>{spot.name}</Text>

                  <View style={styles.metaRow}>
                    <MapPin size={14} color={theme.textSecondary} />
                    <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
                      {spot.area} · {spot.distanceKm.toFixed(1)} km
                    </Text>
                  </View>

                  <View style={[styles.divider, { backgroundColor: theme.line }]} />

                  <View style={styles.bottomRow}>
                    <View style={styles.ratingRow}>
                      <Star size={14} color={theme.star} fill={theme.star} />
                      <Text style={[styles.ratingText, TabularNums, { color: theme.text }]}>
                        {spot.rating.toFixed(2)}
                      </Text>
                      <Text style={[styles.reviewCount, { color: theme.textSecondary }]}>
                        ({spot.reviews})
                      </Text>
                    </View>

                    <Text style={[styles.priceText, TabularNums, { color: theme.text }]}>
                      {formatMoney(spot.carHourlyRate)}/hr · Bike {formatMoney(spot.bikeHourlyRate)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          })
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
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  emptyCta: {
    marginTop: 8,
    alignSelf: 'stretch',
  },
  spotCard: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotName: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  reviewCount: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  priceText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  pressed: {
    opacity: 0.78,
  },
});
