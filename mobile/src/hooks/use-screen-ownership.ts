import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

/**
 * Tracks screen focus ownership across async operations (e.g. API submits before navigation).
 * Losing focus or unmounting invalidates any in-flight operation ID so stale callbacks
 * never trigger navigation, alerts, or state updates on inactive screens.
 */
export function useScreenOwnership(onLoseOwnership?: () => void) {
  const isFocusedRef = useRef(true);
  const operationSeqRef = useRef(0);
  const onLoseRef = useRef(onLoseOwnership);

  useEffect(() => {
    onLoseRef.current = onLoseOwnership;
  }, [onLoseOwnership]);

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      return () => {
        isFocusedRef.current = false;
        operationSeqRef.current += 1;
        onLoseRef.current?.();
      };
    }, []),
  );

  const beginOperation = useCallback((): number => {
    operationSeqRef.current += 1;
    return operationSeqRef.current;
  }, []);

  const isCurrentOperation = useCallback((operationId: number): boolean => {
    return isFocusedRef.current && operationSeqRef.current === operationId;
  }, []);

  return { beginOperation, isCurrentOperation };
}
