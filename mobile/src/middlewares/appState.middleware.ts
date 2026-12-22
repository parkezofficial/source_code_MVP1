import { AppState } from 'react-native';
import { focusManager, onlineManager, type QueryClient } from '@tanstack/react-query';

import { useUiStore } from '@/store/ui.store';

export type ServerTimeFetcher = () => Promise<string | number | null>;
export type ConnectivityRegistrar = (onChange: (isConnected: boolean) => void) => () => void;

export interface AppLifecycleOptions {
  queryClient: QueryClient;
  onSyncServerTime?: ServerTimeFetcher;
  registerConnectivityListener?: ConnectivityRegistrar;
}

/**
 * Computes and persists `serverClockOffset = serverTimeMs - localNowMs`
 * so 15m/20m/24h countdowns remain immune to device clock skew.
 */
export function syncServerClockOffset(
  serverTimeIsoOrMs: string | number,
  localNowMs: number = Date.now(),
): number {
  const serverMs =
    typeof serverTimeIsoOrMs === 'number'
      ? serverTimeIsoOrMs
      : Date.parse(serverTimeIsoOrMs);

  if (!Number.isFinite(serverMs)) {
    return useUiStore.getState().serverClockOffset;
  }

  const offsetMs = Math.round(serverMs - localNowMs);
  useUiStore.getState().setServerClockOffset(offsetMs);
  return offsetMs;
}

/**
 * Attaches foreground (`AppState`) and network reconnect listeners:
 * - Syncs `serverClockOffset` on foreground resume and reconnect
 * - Invalidates TanStack Query caches to recover missed WebSocket events
 * - Keeps TanStack Query `focusManager` and `onlineManager` in sync
 */
export function subscribeAppLifecycle({
  queryClient,
  onSyncServerTime,
  registerConnectivityListener,
}: AppLifecycleOptions): () => void {
  let currentAppState: string = AppState.currentState ?? 'active';
  let wasOffline = useUiStore.getState().isOffline;

  const recoverState = async () => {
    if (onSyncServerTime) {
      try {
        const serverTime = await onSyncServerTime();
        if (serverTime !== null) {
          syncServerClockOffset(serverTime);
        }
      } catch {
        // Ignore transient sync error; next foreground/request will retry
      }
    }
    await queryClient.invalidateQueries();
  };

  const appStateSubscription = AppState.addEventListener('change', (nextState) => {
    const isActive = nextState === 'active';
    focusManager.setFocused(isActive);

    const cameFromBackground = currentAppState !== 'active' && isActive;
    currentAppState = nextState;

    if (cameFromBackground) {
      void recoverState();
    }
  });

  const unsubscribeConnectivity = registerConnectivityListener
    ? registerConnectivityListener((isConnected) => {
        onlineManager.setOnline(isConnected);
        useUiStore.getState().setOffline(!isConnected);

        if (isConnected && wasOffline) {
          wasOffline = false;
          void recoverState();
          return;
        }
        wasOffline = !isConnected;
      })
    : undefined;

  return () => {
    appStateSubscription.remove();
    unsubscribeConnectivity?.();
  };
}
