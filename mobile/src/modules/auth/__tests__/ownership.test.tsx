import { act, render } from '@testing-library/react-native';
import { View } from 'react-native';

import { useScreenOwnership } from '@/hooks/use-screen-ownership';

let mockFocusCleanup: (() => void) | undefined;
let mockFocusEffect: (() => void | (() => void)) | undefined;

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    mockFocusEffect = effect;
  },
}));

describe('useScreenOwnership', () => {
  beforeEach(() => {
    mockFocusCleanup = undefined;
    mockFocusEffect = undefined;
  });

  it('keeps an operation valid while focused and invalidates it on blur or unmount', () => {
    const onLose = jest.fn();
    let api: ReturnType<typeof useScreenOwnership> | undefined;

    function TestHarness() {
      api = useScreenOwnership(onLose);
      return <View />;
    }

    render(<TestHarness />);

    act(() => {
      const cleanup = mockFocusEffect?.();
      mockFocusCleanup = typeof cleanup === 'function' ? cleanup : undefined;
    });

    const op1 = api!.beginOperation();
    expect(api!.isCurrentOperation(op1)).toBe(true);

    // Starting a second operation supersedes the first one
    const op2 = api!.beginOperation();
    expect(api!.isCurrentOperation(op1)).toBe(false);
    expect(api!.isCurrentOperation(op2)).toBe(true);

    // Losing screen ownership (blur/unmount) invalidates the pending operation
    act(() => {
      mockFocusCleanup?.();
    });
    expect(onLose).toHaveBeenCalledTimes(1);
    expect(api!.isCurrentOperation(op2)).toBe(false);
  });
});
