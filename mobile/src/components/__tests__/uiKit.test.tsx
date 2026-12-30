import { act, fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GlassContainer } from '@/components/GlassContainer';
import { NoticeBanner } from '@/components/NoticeBanner';
import { QRCodeDisplay } from '@/components/QRCodeDisplay';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionTitle } from '@/components/SectionTitle';
import { NOTICE_TONES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { useUiStore } from '@/store/ui.store';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, canGoBack: () => true, replace: jest.fn() }),
}));

jest.mock('lucide-react-native', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  const Icon = (props: Record<string, unknown>) => React.createElement(View, props);
  return {
    AlertTriangle: Icon,
    ArrowLeft: Icon,
    CheckCircle2: Icon,
    Info: Icon,
    QrCode: Icon,
    X: Icon,
    XCircle: Icon,
  };
});

jest.mock('react-native-qrcode-svg', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return function MockQRCode(props: { value: string; size: number }) {
    return React.createElement(View, {
      testID: 'mock-qr-svg',
      accessibilityHint: `${props.value}|${props.size}`,
    });
  };
});

describe('Module 3.1 Shared UI Kit components', () => {
  beforeEach(() => {
    useUiStore.getState().clearNotice();
  });

  describe('SectionTitle', () => {
    it('renders title, subtitle, and triggers action callback on press', () => {
      const onAction = jest.fn();
      const { getByText, getByRole } = render(
        <SectionTitle
          title="Nearby Spots"
          subtitle="Within 2 km"
          actionLabel="See all"
          onActionPress={onAction}
        />,
      );

      expect(getByText('Nearby Spots')).toBeTruthy();
      expect(getByText('Within 2 km')).toBeTruthy();

      fireEvent.press(getByRole('button', { name: 'See all' }));
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('returns null when title is blank or whitespace', () => {
      const { toJSON } = render(<SectionTitle title="   " subtitle="Ignored" />);
      expect(toJSON()).toBeNull();
    });

    it('hides action button when onActionPress is omitted', () => {
      const { queryByRole } = render(
        <SectionTitle title="Amenities" actionLabel="Edit" />,
      );
      expect(queryByRole('button')).toBeNull();
    });
  });

  describe('GlassContainer', () => {
    it('renders children safely with fallback surface container', () => {
      const { getByText } = render(
        <GlassContainer>
          <Text>Floating dock content</Text>
        </GlassContainer>,
      );

      expect(getByText('Floating dock content')).toBeTruthy();
    });

    it('supports unpadded mode', () => {
      const { getByText } = render(
        <GlassContainer padded={false}>
          <Text>Compact glass</Text>
        </GlassContainer>,
      );

      expect(getByText('Compact glass')).toBeTruthy();
    });
  });

  describe('NoticeBanner', () => {
    it('renders nothing when there is no active notice or message is blank', () => {
      const { toJSON, rerender } = render(<NoticeBanner autoHideMs={0} />);
      expect(toJSON()).toBeNull();

      act(() => {
        useUiStore.getState().showNotice('   ', NOTICE_TONES.INFO);
      });
      rerender(<NoticeBanner autoHideMs={0} />);
      expect(toJSON()).toBeNull();
    });

    it('renders active notice and clears it when dismiss button is pressed', () => {
      act(() => {
        useUiStore.getState().showNotice('Booking confirmed', NOTICE_TONES.SUCCESS);
      });

      const { getByText, getByRole } = render(<NoticeBanner autoHideMs={0} />);
      expect(getByText('Booking confirmed')).toBeTruthy();

      fireEvent.press(getByRole('button', { name: MESSAGES.uiKit.DISMISS_NOTICE }));
      expect(useUiStore.getState().notice).toBeNull();
    });

    it('auto-dismisses after autoHideMs elapses', () => {
      jest.useFakeTimers();
      try {
        act(() => {
          useUiStore.getState().showNotice('Check-in PIN locked', NOTICE_TONES.ERROR);
        });

        const { getByText } = render(<NoticeBanner autoHideMs={2500} />);
        expect(getByText('Check-in PIN locked')).toBeTruthy();

        act(() => {
          jest.advanceTimersByTime(2500);
        });

        expect(useUiStore.getState().notice).toBeNull();
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('QRCodeDisplay', () => {
    it('renders QR matrix with clamped size, label, and caption', () => {
      const { getByTestId, getByText } = render(
        <QRCodeDisplay value="PULLOVER-BK-101" size={999} label="Gate Pass" />,
      );

      expect(getByText('Gate Pass')).toBeTruthy();
      expect(getByText(MESSAGES.uiKit.QR_SCAN_HINT)).toBeTruthy();
      expect(getByTestId('mock-qr-svg').props.accessibilityHint).toBe('PULLOVER-BK-101|320');
    });

    it('renders safe fallback instead of crashing when value is empty', () => {
      const { queryByTestId, getByText } = render(
        <QRCodeDisplay value="   " label="Gate Pass" />,
      );

      expect(queryByTestId('mock-qr-svg')).toBeNull();
      expect(getByText(MESSAGES.uiKit.QR_UNAVAILABLE)).toBeTruthy();
    });
  });

  describe('ScreenHeader', () => {
    it('renders accessible back button and invokes router.back by default', () => {
      mockBack.mockClear();
      const { getByRole, getByText } = render(
        <ScreenHeader title="Add Vehicle" subtitle="Smart fit" showBack />,
      );

      expect(getByText('Add Vehicle')).toBeTruthy();
      expect(getByText('Smart fit')).toBeTruthy();

      fireEvent.press(getByRole('button', { name: MESSAGES.uiKit.GO_BACK }));
      expect(mockBack).toHaveBeenCalledTimes(1);
    });
  });
});
