import { useRouter, type Href } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ROLE_NAMES } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useRoleStore } from '@/store/role.store';

export interface WorkspaceTabPlaceholderProps {
  title: string;
  subtitle?: string;
  showRoleSwitcher?: boolean;
}

/**
 * Lightweight themed placeholder for role tabs whose full Module 4 feature screens
 * are scheduled next. Includes a shortcut to the shared Role Switcher modal.
 */
export function WorkspaceTabPlaceholder({
  title,
  subtitle,
  showRoleSwitcher = true,
}: WorkspaceTabPlaceholderProps) {
  const router = useRouter();
  const theme = useTheme();
  const role = useRoleStore((s) => s.activeRole);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={title}
        subtitle={subtitle ?? ROLE_NAMES[role]}
      />
      <Card style={styles.card}>
        <Pill label={ROLE_NAMES[role]} tone="primary" />
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          {role === ROLES.COMMERCIAL
            ? MESSAGES.navigation.COMMERCIAL_NO_CHAT_NOTE
            : MESSAGES.navigation.WORKSPACE_PLACEHOLDER_BODY}
        </Text>
        {showRoleSwitcher ? (
          <AppButton
            label={MESSAGES.navigation.SWITCH_ROLE_BUTTON}
            tone="secondary"
            onPress={() => router.push('/modals/role-switcher' as Href)}
          />
        ) : null}
      </Card>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Spacing.two,
  },
  card: {
    marginTop: 12,
    gap: 12,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
