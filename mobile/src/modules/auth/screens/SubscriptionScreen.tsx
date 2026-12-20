import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ShieldCheck } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const PLAN_NAME = 'Pro Lot';

const PLAN_FEATURES = [
  'PIN & QR Gate Verification',
  'Real-Time Empty/Occupied Status',
  'Dedicated ParkEZ quota',
] as const;

export function SubscriptionScreen() {
  const router = useRouter();
  const theme = useTheme();

  const handleContinue = () => {
    router.replace('/(tabs)/explore');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Commercial Lot Plans"
          subtitle="Choose a tier based on the total number of parking bays you operate."
          showBack
        />

        <Card style={[styles.planCard, { backgroundColor: '#040404', borderColor: '#040404' }]}>
          <View style={styles.planTop}>
            <View>
              <Text style={styles.planName}>{PLAN_NAME}</Text>
              <Text style={styles.planSub}>Up to 50 dedicated ParkEZ bays</Text>
            </View>
            <Pill label="Selected" tone="primary" />
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹1,999</Text>
            <Text style={styles.period}>/ month</Text>
          </View>

          <View style={styles.featuresList}>
            {PLAN_FEATURES.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <Check size={16} color={theme.primary} strokeWidth={2.5} />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.noticeCard}>
          <ShieldCheck size={20} color="#166534" />
          <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
            Your plan choice is saved for this local preview. No payment method or
            online checkout is collected here.
          </Text>
        </Card>

        <AppButton
          label={`Continue with ${PLAN_NAME}`}
          tone="primary"
          onPress={handleContinue}
          style={styles.cta}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  planCard: {
    marginTop: 16,
    padding: 20,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  planName: {
    color: '#FFFFFF',
    fontFamily: Fonts.heading,
    fontSize: 20,
  },
  planSub: {
    color: '#BDBDBD',
    fontFamily: Fonts.body,
    fontSize: 13,
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 20,
  },
  price: {
    color: '#FFFFFF',
    fontFamily: Fonts.heading,
    fontSize: 32,
  },
  period: {
    color: '#BDBDBD',
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  featuresList: {
    marginTop: 18,
    gap: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    color: '#FFFFFF',
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  noticeCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  cta: {
    marginTop: 22,
  },
});
