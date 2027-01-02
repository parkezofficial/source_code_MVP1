import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** Spring physics tuned for a fluid, liquid-like glide without excessive bounce. */
export const LIQUID_PILL_SPRING = {
  damping: 18,
  stiffness: 225,
  mass: 0.8,
} as const;

/** Result of computing distance-scaled squash-and-stretch factors for a pill jump. */
export interface LiquidStretchFactors {
  scaleX: number;
  scaleY: number;
}

/**
 * Pure helper computing horizontal stretch (`scaleX`) and vertical squish (`scaleY`)
 * based on how many slots the liquid pill travels (`distance >= 1`).
 * Longer jumps stretch slightly more while clamping safely so the pill never distorts.
 */
export function computeLiquidStretch(distance: number): LiquidStretchFactors {
  const safeDistance = Math.max(0, Math.abs(Math.round(distance)));
  if (safeDistance === 0) {
    return { scaleX: 1, scaleY: 1 };
  }
  const scaleX = Math.min(1.18, Number((1.08 + (safeDistance - 1) * 0.04).toFixed(3)));
  const scaleY = Math.max(0.9, Number((0.94 - (safeDistance - 1) * 0.015).toFixed(3)));
  return { scaleX, scaleY };
}

export interface UseLiquidPillOptions {
  /**
   * Active visible slot index (`>= 0`), or `-1` when on a hidden sub-route
   * (e.g. `analytics`, `booking-verify`) to keep the pill parked on its previous slot.
   */
  activeIndex: number;
  /** Width of a single tab/segment slot in dp (`0` until `onLayout` measures the track). */
  slotWidth: number;
}

/**
 * Shared 60fps Reanimated hook driving PullOver's **Liquid Sliding Pill** indicator
 * in both `FloatingTabBar` and `LiquidSegmentedControl`.
 *
 * - Runs completely on the UI thread via `useSharedValue` + `useAnimatedStyle`
 * - Respects OS Reduce Motion (`useReducedMotion()`) by snapping cleanly without stretch
 * - Avoids ref reads during render to stay 100% compatible with React Compiler
 */
export function useLiquidPill({ activeIndex, slotWidth }: UseLiquidPillOptions) {
  const reducedMotion = Boolean(useReducedMotion());
  const lastIndexRef = useRef(0);
  const hasInitializedRef = useRef(false);

  const pillX = useSharedValue(0);
  const pillScaleX = useSharedValue(1);
  const pillScaleY = useSharedValue(1);

  useEffect(() => {
    if (slotWidth <= 0) return;

    const targetIndex = activeIndex >= 0 ? activeIndex : lastIndexRef.current;
    const targetX = targetIndex * slotWidth;
    const prevIndex = lastIndexRef.current;
    lastIndexRef.current = targetIndex;

    // Snap immediately on first layout pass or when OS Reduce Motion is enabled.
    if (!hasInitializedRef.current || reducedMotion) {
      hasInitializedRef.current = true;
      pillX.value = targetX;
      pillScaleX.value = 1;
      pillScaleY.value = 1;
      return;
    }

    pillX.value = withSpring(targetX, LIQUID_PILL_SPRING);

    const distance = Math.abs(targetIndex - prevIndex);
    if (distance > 0) {
      const { scaleX, scaleY } = computeLiquidStretch(distance);
      pillScaleX.value = withSequence(
        withTiming(scaleX, { duration: 108 }),
        withSpring(1, LIQUID_PILL_SPRING),
      );
      pillScaleY.value = withSequence(
        withTiming(scaleY, { duration: 108 }),
        withSpring(1, LIQUID_PILL_SPRING),
      );
    }
  }, [activeIndex, slotWidth, reducedMotion, pillX, pillScaleX, pillScaleY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pillX.value },
      { scaleX: pillScaleX.value },
      { scaleY: pillScaleY.value },
    ],
  }));

  return { animatedStyle, reducedMotion };
}
