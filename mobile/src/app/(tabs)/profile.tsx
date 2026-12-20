import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ROLE_NAMES } from '@/constants/parkez';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';
import type { Role } from '@/types/domain';

const SWITCHABLE_ROLES: Role[] = ['driver', 'homeowner', 'commercial'];

export default function ProfileTabRoute() {
  const theme = useTheme();
  const role = useParkezStore((s) => s.role);
  const setRole = useParkezStore((s) => s.setRole);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Profile & Chat"
        subtitle={`Active workspace: ${ROLE_NAMES[role]}`}
      />
      <Card style={styles.card}>
        <Pill label={ROLE_NAMES[role]} tone="primary" />
        <Text style={[styles.sectionLabel, { color: theme.text }]}>
          Switch Role Workspace
        </Text>
        <View style={styles.roleButtons}>
          {SWITCHABLE_ROLES.map((item) => (
            <AppButton
              key={item}
              label={ROLE_NAMES[item]}
              tone={role === item ? 'dark' : 'secondary'}
              onPress={() => setRole(item)}
            />
          ))}
        </View>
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
    gap: 12,
  },
  sectionLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
  },
  roleButtons: {
    gap: 8,
  },
});
