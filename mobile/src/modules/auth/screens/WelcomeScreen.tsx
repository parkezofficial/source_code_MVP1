import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

export function WelcomeScreen() {
  const router = useRouter();
  const theme = useTheme();

  const handleContinue = () => {
    router.push('/onboarding/phone');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.heroSection}>
        <View style={styles.brandRow}>
          <View style={[styles.brandIcon, { backgroundColor: theme.primary }]}>
            <Text style={styles.brandIconText}>P</Text>
          </View>
          <Text style={[styles.brandName, { color: theme.text }]}>PullOver</Text>
        </View>

        <View style={styles.illustrationStage}>
          <View style={[styles.floatingPillTop, { backgroundColor: theme.surface }]}>
            <MaterialCommunityIcons name="shield-check" size={20} color={theme.text} />
            <Text style={[styles.floatingPillText, { color: theme.text }]}>Verified</Text>
          </View>

          <View style={[styles.floatingPillRight, { backgroundColor: theme.surface }]}>
            <MaterialCommunityIcons name="currency-inr" size={18} color={theme.text} />
            <Text style={[styles.floatingPillText, { color: theme.text }]}>Cash only</Text>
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
          <Text style={{ color: theme.textSecondary }}>Best </Text>
          <Text style={{ color: theme.text }}>for </Text>
          <Text style={{ color: theme.textSecondary }}>your{'\n'}</Text>
          <Text style={{ color: theme.text }}>daily parking</Text>
        </Text>

        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Find verified neighborhood driveways and lots with transparent cash pricing.
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            accessibilityLabel="Continue with Google"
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
            accessibilityLabel="Continue with Apple"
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
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
            onPress={handleContinue}
          >
            <Text style={styles.primaryButtonText}>Sign in</Text>
          </Pressable>
        </View>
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
  pressed: {
    opacity: 0.78,
  },
});
