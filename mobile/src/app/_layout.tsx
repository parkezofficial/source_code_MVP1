import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';

import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';

import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { NoticeBanner } from '@/components/NoticeBanner';
import { Colors, Spacing } from '@/constants/ConstantsTheme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { subscribeAppLifecycle } from '@/middlewares/appState.middleware';
import { apiClient } from '@/services/api/client';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuthStore } from '@/store/auth.store';

export { AppErrorBoundary as ErrorBoundary };

SplashScreen.preventAutoHideAsync();

if (__DEV__) {
  // Lazy-require keeps __mocks__ tree-shaken from production release bundles.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { installDevMockHandler } = require('@/services/__mocks__/devMockHandler') as {
    installDevMockHandler: () => void;
  };
  installDevMockHandler();
}

/** Shared TanStack Query client for caching server data across all feature modules. */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

/**
 * Floating safe-area overlay that renders global `NoticeBanner` alerts
 * above active screens without shifting screen layouts.
 */
function GlobalNoticeOverlay() {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.noticeOverlay, { top: insets.top + Spacing.two }]}
    >
      <NoticeBanner />
    </View>
  );
}

/**
 * Root application shell wrapping all Expo Router screens with gesture handling,
 * safe-area insets, TanStack Query, bottom sheets, theme tokens, and global notices.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isHydrated = useAuthStore((state) => state.isHydrated);

  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  useEffect(() => {
    void useAuthStore.getState().hydrate();
  }, []);

  useEffect(() => {
    return subscribeAppLifecycle({
      queryClient,
      onSyncServerTime: async () => {
        const config = await apiClient.get<{ serverTime?: string }>(ENDPOINTS.APP_CONFIG, {
          requiresAuth: false,
        });
        return config?.serverTime ?? null;
      },
    });
  }, []);

  const isReady = (fontsLoaded || Boolean(fontError)) && isHydrated;

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  const palette = colorScheme === 'dark' ? Colors.dark : Colors.light;
  const baseTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.backgroundElement,
      text: palette.text,
      border: palette.backgroundElement,
    },
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <BottomSheetModalProvider>
            <ThemeProvider value={navigationTheme}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen
                  name="modals/role-switcher"
                  options={{ presentation: 'modal' }}
                />
              </Stack>
              <GlobalNoticeOverlay />
              <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
            </ThemeProvider>
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  noticeOverlay: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    zIndex: 200,
  },
});
