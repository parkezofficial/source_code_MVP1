import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { Building2 } from 'lucide-react-native';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MESSAGES } from '@/constants/ConstantsMessages';
import { Colors, Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

/** Onboarding landing welcome screen introducing PullOver's cash-only parking marketplace. */
export function WelcomeScreen() {
  const router = useRouter();
  const theme = useTheme();

  const handleContinue = () => {
    router.push('/onboarding/phone');
  };

  /** Routes Commercial Parking Space Owners to their dedicated commercial login flow. */
  const handleCommercialLogin = () => {
    router.push('/onboarding/commercial-login' as Href);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.heroSection}>
        <View style={styles.brandRow}>
          <View style={[styles.brandIcon, { backgroundColor: theme.primary }]}>
            <Text style={styles.brandIconText}>{MESSAGES.onboarding.BRAND_MARK}</Text>
          </View>
          <Text style={[styles.brandName, { color: theme.text }]}>
            {MESSAGES.onboarding.BRAND_NAME}
          </Text>
        </View>

        <View style={styles.illustrationStage}>
          <View style={[styles.floatingPillTop, { backgroundColor: theme.surface }]}>
            <MaterialCommunityIcons name="shield-check" size={20} color={theme.text} />
            <Text style={[styles.floatingPillText, { color: theme.text }]}>
              {MESSAGES.onboarding.BADGE_VERIFIED}
            </Text>
          </View>

          <View style={[styles.floatingPillRight, { backgroundColor: theme.surface }]}>
            <MaterialCommunityIcons name="currency-inr" size={18} color={theme.text} />
            <Text style={[styles.floatingPillText, { color: theme.text }]}>
              {MESSAGES.onboarding.BADGE_CASH_ONLY}
            </Text>
          </View>

          <View style={[styles.heroCircle, { backgroundColor: theme.background }]}>
            <Image
              source={require('../../../../assets/images/img.png')}
              style={styles.carImage}
              contentFit="contain"
              contentPosition="center"
            />
          </View>
        </View>
      </View>

      <View style={[styles.bottomCard, { backgroundColor: theme.surface }]}>
        <Text style={styles.headline}>
          <Text style={{ color: theme.textSecondary }}>
            {MESSAGES.onboarding.HERO_HEADLINE_BEST}
          </Text>
          <Text style={{ color: theme.text }}>
            {MESSAGES.onboarding.HERO_HEADLINE_FOR}
          </Text>
          <Text style={{ color: theme.textSecondary }}>
            {MESSAGES.onboarding.HERO_HEADLINE_YOUR}
            {'\n'}
          </Text>
          <Text style={{ color: theme.text }}>
            {MESSAGES.onboarding.HERO_HEADLINE_TAIL}
          </Text>
        </Text>

        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {MESSAGES.onboarding.HERO_SUBTITLE}
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.GOOGLE_A11Y}
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: theme.buttonSecondary },
              pressed && styles.pressed,
            ]}
            onPress={handleContinue}
          >
            <FontAwesome name="google" size={20} color={theme.googleBlue} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.APPLE_A11Y}
            style={({ pressed }) => [
              styles.iconButton,
              { backgroundColor: theme.buttonSecondary },
              pressed && styles.pressed,
            ]}
            onPress={handleContinue}
          >
            <FontAwesome name="apple" size={21} color={theme.text} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={MESSAGES.onboarding.SIGN_IN_CTA}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
            onPress={handleContinue}
          >
            <Text style={styles.primaryButtonText}>{MESSAGES.onboarding.SIGN_IN_CTA}</Text>
          </Pressable>
        </View>

        {/* Dedicated entry point for Commercial Parking Space Owners */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={MESSAGES.onboarding.COMMERCIAL_PORTAL_CTA}
          style={({ pressed }) => [
            styles.commercialPortalButton,
            {
              borderColor: theme.backgroundElement,
              backgroundColor: theme.background,
            },
            pressed && styles.pressed,
          ]}
          onPress={handleCommercialLogin}
        >
          <Building2 size={18} color={theme.text} />
          <View style={styles.commercialPortalCopy}>
            <Text style={[styles.commercialPrompt, { color: theme.textSecondary }]}>
              {MESSAGES.onboarding.COMMERCIAL_PORTAL_PROMPT}
            </Text>
            <Text style={[styles.commercialCta, { color: theme.text }]}>
              {MESSAGES.onboarding.COMMERCIAL_PORTAL_CTA}
            </Text>
          </View>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  heroSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconText: {
    color: Colors.light.onPrimary,
    fontFamily: Fonts.heading,
    fontSize: 20,
  },
  brandName: {
    fontFamily: Fonts.heading,
    fontSize: 21,
    letterSpacing: -0.6,
  },
  illustrationStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroCircle: {
    width: 325,
    height: 420,
    borderRadius: 130,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  carImage: {
    width: 325,
    height: 380,
  },
  floatingPillTop: {
    position: 'absolute',
    top: 25,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 2,
  },
  floatingPillRight: {
    position: 'absolute',
    bottom: 28,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 2,
  },
  floatingPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  bottomCard: {
    marginHorizontal: 14,
    marginBottom: 12,
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
  },
  headline: {
    fontFamily: Fonts.heading,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 26,
  },
  iconButton: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: Colors.light.onPrimary,
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
  },
  commercialPortalButton: {
    marginTop: 14,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  commercialPortalCopy: {
    flex: 1,
  },
  commercialPrompt: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  commercialCta: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    marginTop: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
