import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CONST_SETTLEMENT_CASH } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app.store';

export default function BookingsTabRoute() {
  const theme = useTheme();
  const bookings = useAppStore((s) => s.bookings);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={MESSAGES.bookings.MY_BOOKINGS_TITLE}
        subtitle={MESSAGES.bookings.ACTIVE_OR_UPCOMING(bookings.length)}
      />
      <Card style={styles.card}>
        <Pill label={CONST_SETTLEMENT_CASH} tone="primary" />
        <Text style={[styles.placeholder, { color: theme.textSecondary }]}>
          {MESSAGES.bookings.PLACEHOLDER}
        </Text>
      </Card>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  card: {
    marginTop: 12,
    gap: 10,
  },
  placeholder: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
