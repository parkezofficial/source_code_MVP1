import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ONBOARDING_TERMS } from '@/constants/ConstantsAppConfig';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Read-only reference view of PullOver's Community Terms & Cash Rules,
 * opened from Settings so users can review already-accepted terms without
 * being prompted to accept & continue again.
 */
export function TermsReferenceScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={MESSAGES.onboarding.TERMS_SCREEN_TITLE}
          subtitle={MESSAGES.profile.SETTINGS_TERMS_REF_SUBTITLE}
          showBack
        />

        <View style={styles.pillRow}>
          <Pill
            label={MESSAGES.profile.SETTINGS_TERMS_ACCEPTED_BADGE}
            tone="good"
            icon={<Check size={13} color={theme.successDark} strokeWidth={3} />}
          />
        </View>

        <View style={styles.termsList}>
          {ONBOARDING_TERMS.map((item) => (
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
});
