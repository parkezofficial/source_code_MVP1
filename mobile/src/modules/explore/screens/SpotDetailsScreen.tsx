import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Heart,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';
import { formatMoney } from '@/utils/formatters';
import { getSpotRate } from '@/utils/pricing';
import { checkVehicleFit } from '@/utils/vehicleFit';

const SPOT_IMAGES = {
  home: require('../../../../assets/images/spots/greenwood-driveway.png'),
  commercial: require('../../../../assets/images/spots/metro-commercial-deck.png'),
} as const;

export function SpotDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const spots = useParkezStore((s) => s.spots);
  const vehicles = useParkezStore((s) => s.vehicles);
  const selectedVehicleId = useParkezStore((s) => s.selectedVehicleId);
  const savedSpotIds = useParkezStore((s) => s.savedSpotIds);
  const toggleSavedSpot = useParkezStore((s) => s.toggleSavedSpot);

  const spot = spots.find((item) => item.id === id) ?? spots[0];
  const vehicle = vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0];

  if (!spot) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title="Spot Details" showBack />
          <Card>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Parking spot not found
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const isSaved = savedSpotIds.includes(spot.id);
  const fit = vehicle ? checkVehicleFit(vehicle, spot) : null;
  const hourly = getSpotRate(spot, vehicle?.type ?? 'car', 'Hour');
  const daily = getSpotRate(spot, vehicle?.type ?? 'car', 'Day');
  const monthly = getSpotRate(spot, vehicle?.type ?? 'car', 'Month');

  const handleCall = () => {
    Linking.openURL(`tel:${spot.phone.replace(/\s+/g, '')}`);
  };

  const handleReserve = () => {
    Alert.alert(
      'Cash Booking Preview',
      `Locked rate: ${formatMoney(hourly)}/hr at ${spot.name}. Booking Summary & Live Session screens will be wired in the next step.`,
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.page}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title="Spot Details"
            showBack
            right={
              <Pressable
                onPress={() => toggleSavedSpot(spot.id)}
                style={[styles.iconBtn, { backgroundColor: theme.surface }]}
              >
                <Heart
                  size={20}
                  color={isSaved ? '#EF4444' : theme.text}
                  fill={isSaved ? '#EF4444' : 'transparent'}
                />
              </Pressable>
            }
          />

          <Image
            source={SPOT_IMAGES[spot.imageKey]}
            style={styles.heroImage}
            contentFit="cover"
          />

          <View style={styles.titleSection}>
            <View style={styles.pillRow}>
              <Pill
                label={spot.type === 'home' ? 'Home Driveway' : 'Commercial Lot'}
                tone="primary"
              />
              <View style={styles.ratingRow}>
                <Star size={14} color="#F59E0B" fill="#F59E0B" />
                <Text style={[styles.ratingText, { color: theme.text }]}>
                  {spot.rating.toFixed(2)} ({spot.reviews} reviews)
                </Text>
              </View>
            </View>

            <Text style={[styles.spotTitle, { color: theme.text }]}>
              {spot.name}
            </Text>

            <View style={styles.addressRow}>
              <MapPin size={14} color={theme.textSecondary} />
              <Text style={[styles.addressText, { color: theme.textSecondary }]}>
                {spot.address} · {spot.distanceKm.toFixed(2)} km away
              </Text>
            </View>
          </View>

          {fit ? (
            <Card
              style={[
                styles.fitCard,
                {
                  backgroundColor: fit.fits ? '#ECFDF5' : '#FEF2F2',
                  borderColor: fit.fits ? '#86EFAC' : '#FECACA',
                },
              ]}
            >
              {fit.fits ? (
                <CheckCircle2 size={20} color="#16A34A" />
              ) : (
                <ShieldAlert size={20} color="#DC2626" />
              )}
              <View style={styles.fitContent}>
                <Text
                  style={[
                    styles.fitTitle,
                    { color: fit.fits ? '#166534' : '#991B1B' },
                  ]}
                >
                  {fit.fits ? 'Smart Fit: Cleared' : 'Smart Fit: Too Tight'}
                </Text>
                <Text
                  style={[
                    styles.fitReason,
                    { color: fit.fits ? '#15803D' : '#B91C1C' },
                  ]}
                >
                  {fit.reason} (Max {spot.maxLengthM}m × {spot.maxWidthM}m × {spot.maxHeightM}m)
                </Text>
              </View>
            </Card>
          ) : null}

          <Card style={styles.hostCard}>
            <View style={styles.hostInfo}>
              <View style={styles.hostTitleRow}>
                <Text style={[styles.hostName, { color: theme.text }]}>
                  {spot.host}
                </Text>
                {spot.verified ? (
                  <ShieldCheck size={16} color="#16A34A" />
                ) : null}
              </View>
              <Text style={[styles.hostSub, { color: theme.textSecondary }]}>
                Verified ParkEZ Host · {spot.phone}
              </Text>
            </View>

            <Pressable
              onPress={handleCall}
              style={[styles.callBtn, { backgroundColor: theme.buttonSecondary }]}
            >
              <Phone size={16} color={theme.text} />
              <Text style={[styles.callText, { color: theme.text }]}>Call</Text>
            </Pressable>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Cash Pricing ({vehicle?.type === 'bike' ? 'Bike' : 'Car'})
            </Text>
            <View style={styles.pricingRow}>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>Hourly</Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>{formatMoney(hourly)}</Text>
              </View>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>Daily</Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>{formatMoney(daily)}</Text>
              </View>
              <View style={[styles.priceBox, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.priceLabel, { color: theme.textSecondary }]}>Monthly</Text>
                <Text style={[styles.priceValue, { color: theme.text }]}>{formatMoney(monthly)}</Text>
              </View>
            </View>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Amenities</Text>
            <View style={styles.amenitiesWrap}>
              {spot.amenities.map((amenity) => (
                <Pill key={amenity} label={amenity} tone="soft" />
              ))}
            </View>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Spot Rules</Text>
            <View style={styles.rulesList}>
              {spot.rules.map((rule) => (
                <Text key={rule} style={[styles.ruleItem, { color: theme.textSecondary }]}>
                  • {rule}
                </Text>
              ))}
            </View>
          </Card>
        </ScrollView>

        <View
          style={[
            styles.bottomDock,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.backgroundElement,
            },
          ]}
        >
          <View>
            <Text style={[styles.dockLabel, { color: theme.textSecondary }]}>
              Locked Cash Rate
            </Text>
            <Text style={[styles.dockPrice, { color: theme.text }]}>
              {formatMoney(hourly)}/hr
            </Text>
          </View>
          <AppButton
            label="Reserve with Cash"
            tone="primary"
            disabled={fit ? !fit.fits : false}
            onPress={handleReserve}
            style={styles.dockBtn}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 14,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: 200,
    borderRadius: 20,
  },
  titleSection: {
    gap: 6,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  spotTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    letterSpacing: -0.4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    flex: 1,
  },
  fitCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  fitContent: {
    flex: 1,
  },
  fitTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
  },
  fitReason: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hostInfo: {
    flex: 1,
  },
  hostTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hostName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  hostSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  callText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  sectionCard: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  pricingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priceBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  priceLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  priceValue: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    marginTop: 2,
  },
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rulesList: {
    gap: 6,
  },
  ruleItem: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  bottomDock: {
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  dockLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  dockPrice: {
    fontFamily: Fonts.heading,
    fontSize: 20,
  },
  dockBtn: {
    flex: 1,
  },
});
