import {
  computeLiquidStretch,
  LIQUID_PILL_SPRING,
} from '@/hooks/use-liquid-pill';

jest.mock('react-native-reanimated', () => ({
  useAnimatedStyle: jest.fn(),
  useReducedMotion: jest.fn(() => false),
  useSharedValue: jest.fn((initial: number) => ({ value: initial })),
  withSequence: jest.fn(),
  withSpring: jest.fn(),
  withTiming: jest.fn(),
}));

describe('use-liquid-pill helpers', () => {
  it('returns neutral scale (1, 1) when jump distance is zero', () => {
    expect(computeLiquidStretch(0)).toEqual({ scaleX: 1, scaleY: 1 });
  });

  it('scales horizontal stretch and vertical squish smoothly with tab jump distance', () => {
    const step1 = computeLiquidStretch(1);
    const step2 = computeLiquidStretch(2);
    const step3 = computeLiquidStretch(3);

    expect(step1.scaleX).toBeGreaterThan(1);
    expect(step1.scaleY).toBeLessThan(1);
    expect(step2.scaleX).toBeGreaterThan(step1.scaleX);
    expect(step2.scaleY).toBeLessThan(step1.scaleY);
    expect(step3.scaleX).toBeGreaterThanOrEqual(step2.scaleX);
  });

  it('clamps extreme jump distances within safe visual bounds', () => {
    const hugeJump = computeLiquidStretch(20);
    expect(hugeJump.scaleX).toBeLessThanOrEqual(1.18);
    expect(hugeJump.scaleY).toBeGreaterThanOrEqual(0.9);
  });

  it('exports tuned spring config constants', () => {
    expect(LIQUID_PILL_SPRING.damping).toBeGreaterThan(0);
    expect(LIQUID_PILL_SPRING.stiffness).toBeGreaterThan(0);
  });
});
