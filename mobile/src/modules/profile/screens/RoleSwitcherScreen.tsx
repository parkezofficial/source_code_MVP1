import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Building2, CarFront, Check, Home, LogIn } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  ROLE_LANDING_ROUTES,
  ROLE_NAMES,
  SWITCHABLE_ROLES,
} from '@/constants/ConstantsAppConfig';
import { ACCOUNT_SCOPES, ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';
import type { Role } from '@/types/TypesDomain';

const ROLE_ICONS: Record<Exclude<Role, typeof ROLES.ADMIN>, typeof CarFront> = {
  [ROLES.DRIVER]: CarFront,
  [ROLES.HOMEOWNER]: Home,
  [ROLES.COMMERCIAL]: Building2,
};

/**
 * Shared modal screen for switching workspaces while enforcing strict credential isolation:
 * - Personal accounts (`ACCOUNT_SCOPES.PERSONAL`) can switch freely between Driver and
 *   Private Space Owner, but tapping Commercial Lot Owner logs out and opens `/onboarding/commercial-login`.
 * - Commercial accounts (`ACCOUNT_SCOPES.COMMERCIAL`) are locked to Commercial Lot Owner;
 *   tapping Driver or Private Space Owner logs out and opens `/onboarding/phone`.
 */
export function RoleSwitcherScreen() {
  const router = useRouter();
  const theme = useTheme();
  const activeRole = useRoleStore((s) => s.activeRole);
  const setRole = useRoleStore((s) => s.setRole);
  const accountScope = useAuthStore((s) => s.accountScope);
  const [switching, setSwitching] = useState(false);

  const isCommercialSession = accountScope === ACCOUNT_SCOPES.COMMERCIAL;

  /** Returns true when moving to `nextRole` crosses the Personal <-> Commercial credential boundary. */
  const requiresPortalLogin = (nextRole: Exclude<Role, typeof ROLES.ADMIN>): boolean => {
    if (isCommercialSession) {
      return nextRole !== ROLES.COMMERCIAL;
    }
    return nextRole === ROLES.COMMERCIAL;
  };

  const handleSelectRole = async (nextRole: Exclude<Role, typeof ROLES.ADMIN>) => {
    if (switching) return;

    // Cross-portal switch is forbidden in-place: sign out and route to the target portal's login screen.
    if (requiresPortalLogin(nextRole)) {
      setSwitching(true);
      try {
        await authService.logout();
        router.replace(
          (nextRole === ROLES.COMMERCIAL
            ? '/onboarding/commercial-login'
            : '/onboarding/phone') as Href,
        );
      } finally {
        setSwitching(false);
      }
      return;
    }

    setRole(nextRole);
    router.replace(ROLE_LANDING_ROUTES[nextRole] as Href);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <ScreenHeader
          title={MESSAGES.navigation.ROLE_SWITCHER_TITLE}
          subtitle={MESSAGES.navigation.ROLE_SWITCHER_SUBTITLE}
          showBack
        />

        <Text style={[styles.scopeNote, { color: theme.textSecondary }]}>
          {isCommercialSession
            ? MESSAGES.navigation.COMMERCIAL_SCOPE_NOTE
            : MESSAGES.navigation.PERSONAL_SCOPE_NOTE}
        </Text>

        <View style={styles.list}>
          {SWITCHABLE_ROLES.map((roleOption) => {
            const isSelected = activeRole === roleOption && !requiresPortalLogin(roleOption);
            const crossesPortal = requiresPortalLogin(roleOption);
            const Icon = ROLE_ICONS[roleOption];

            return (
              <Pressable
                key={roleOption}
                accessibilityRole="radio"
                accessibilityLabel={ROLE_NAMES[roleOption]}
                accessibilityState={{ selected: isSelected }}
                disabled={switching}
                onPress={() => void handleSelectRole(roleOption)}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <Card
                  style={[
                    styles.roleCard,
                    isSelected && {
                      borderColor: theme.primary,
                      borderWidth: 2,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: isSelected
                          ? theme.primary
                          : theme.buttonSecondary,
                      },
                    ]}
                  >
                    <Icon
                      size={20}
                      color={isSelected ? theme.onPrimary : theme.text}
                    />
                  </View>

                  <View style={styles.roleBody}>
                    <Text style={[styles.roleName, { color: theme.text }]}>
                      {ROLE_NAMES[roleOption]}
                    </Text>
                    {crossesPortal ? (
                      <View style={styles.badgeWrap}>
                        <Pill
                          label={
                            roleOption === ROLES.COMMERCIAL
                              ? MESSAGES.navigation.REQUIRES_COMMERCIAL_LOGIN_BADGE
                              : MESSAGES.navigation.REQUIRES_PERSONAL_LOGIN_BADGE
                          }
                          tone="warning"
                        />
                      </View>
                    ) : null}
                  </View>

                  {crossesPortal ? (
                    <LogIn size={18} color={theme.textSecondary} />
                  ) : (
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: isSelected ? theme.primary : 'transparent',
                          borderColor: isSelected
                            ? theme.primary
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {isSelected ? (
                        <Check size={14} color={theme.onPrimary} strokeWidth={3} />
                      ) : null}
                    </View>
                  )}
                </Card>
              </Pressable>
            );
          })}
        </View>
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
    paddingHorizontal: 20,
    paddingTop: Spacing.two,
  },
  scopeNote: {
    marginTop: Spacing.two,
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  list: {
    marginTop: Spacing.three,
    gap: 12,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBody: {
    flex: 1,
    gap: 6,
  },
  roleName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  badgeWrap: {
    alignSelf: 'flex-start',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});
