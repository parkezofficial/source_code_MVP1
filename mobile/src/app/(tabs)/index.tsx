
import { StyleSheet } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { CONST_WELCOME_MSG, MESSAGES } from '@/constants/ConstantsMessages';

export default function HomeScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">{CONST_WELCOME_MSG}</ThemedText>

      <ThemedText type="default">
        {MESSAGES.onboarding.HOME_PLACEHOLDER}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
