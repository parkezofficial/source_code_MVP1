import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';

const TERMS = [
  {
    number: '01',
    title: 'Cash-Only Settlement',
    copy: 'All payments are settled 100% in cash upon arrival. No card transactions, wallets, or platform fees.',
  },
  {
    number: '02',
    title: 'No Extra-Money Demands',
    copy: 'Hosts may never demand more than the Locked Agreed Cash Price shown at booking.',
  },
  {
    number: '03',
    title: 'Vehicle & Bay Liability',
    copy: 'Drivers are responsible for parking within marked boundaries and adhering to height clearance limits.',
  },
  {
    number: '04',
    title: 'Cancellation Grace Window',
    copy: 'Free cancellation is guaranteed up to 30 minutes before booking start time.',
  },
] as const;

export function TermsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const storedAccepted = useParkezStore((s) => s.termsAccepted);
  const acceptTerms = useParkezStore((s) => s.acceptTerms);
  const [agreed, setAgreed] = useState(storedAccepted);

  const handleContinue = () => {
    if (!agreed) return;
    acceptTerms();
    router.push('/onboarding/roles' as Href);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Community Terms"
          subtitle="Please review our core rules before using ParkEZ."
          showBack
        />

        <View style={styles.pillRow}>
          <Pill label="STEP 3 OF 4" tone="primary" />
        </View>

        <View style={styles.termsList}>
          {TERMS.map((item) => (
            <Card key={item.number} style={styles.termCard}>
              <View style={[styles.badge, { backgroundColor: theme.buttonSecondary }]}>
                <Text style={[styles.badgeText, { color: theme.text }]}>
                  {item.number}
                </Text>
              </View>
              <View style={styles.termContent}>
                <Text style={[styles.termTitle, { color: theme.text }]}>
                  {item.title}
                </Text>
                <Text style={[styles.termCopy, { color: theme.textSecondary }]}>
                  {item.copy}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed((prev) => !prev)}
          style={({ pressed }) => [
            styles.agreeBox,
            {
              backgroundColor: theme.surface,
              borderColor: agreed ? theme.primary : theme.backgroundElement,
            },
            pressed && styles.pressed,
          ]}
        >
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: agreed ? theme.primary : 'transparent',
                borderColor: agreed ? theme.primary : theme.textSecondary,
              },
            ]}
          >
            {agreed ? <Check size={14} color="#040404" strokeWidth={3} /> : null}
          </View>
          <Text style={[styles.agreeText, { color: theme.text }]}>
            I agree to the Cash Terms & Community Rules
          </Text>
        </Pressable>

        <AppButton
          label="Accept & Continue"
          tone="primary"
          disabled={!agreed}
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
  pillRow: {
    marginTop: 4,
    marginBottom: 16,
  },
  termsList: {
    gap: 12,
  },
  termCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
  },
  termContent: {
    flex: 1,
  },
  termTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  termCopy: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  agreeBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeText: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  cta: {
    marginTop: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
