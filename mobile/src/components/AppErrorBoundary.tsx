import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ErrorBoundaryProps } from 'expo-router';
import { AlertTriangle } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Root Expo Router ErrorBoundary fallback so an uncaught render failure in one
 * screen never crashes the entire app without a recovery path.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const theme = useTheme();

  if (__DEV__) {
    console.warn('[AppErrorBoundary]', error.message);
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Card style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: theme.dangerBg }]}>
            <AlertTriangle size={24} color={theme.dangerText} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>
            {MESSAGES.network.BOUNDARY_TITLE}
          </Text>
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            {MESSAGES.network.BOUNDARY_BODY}
          </Text>
          <AppButton
            label={MESSAGES.network.BOUNDARY_RETRY}
            tone="primary"
            onPress={() => void retry()}
            style={styles.retryBtn}
          />
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  card: {
    alignItems: 'center',
    padding: Spacing.four,
    gap: 12,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryBtn: {
    alignSelf: 'stretch',
    marginTop: 4,
  },
});
