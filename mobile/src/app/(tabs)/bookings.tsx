import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';

export default function BookingsTabRoute() {
  const theme = useTheme();
  const bookings = useParkezStore((s) => s.bookings);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="My Bookings"
        subtitle={`${bookings.length} active or upcoming`}
      />
      <Card style={styles.card}>
        <Pill label="Cash at spot" tone="primary" />
        <Text style={[styles.placeholder, { color: theme.textSecondary }]}>
          Bookings list and active parking session shortcuts will live here.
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
