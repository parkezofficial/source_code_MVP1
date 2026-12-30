import { useState } from 'react';

import {
  CHECK_IN_CHALLENGE_DEFAULTS,
  NOTICE_TONES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { stripNonDigits } from '@/constants/ConstantsValidation';
import { AppApiError } from '@/middlewares/error.interceptor';
import { checkInService } from '@/services/checkin.service';
import { useUiStore } from '@/store/ui.store';

interface UseDriverCheckInOptions {
  bookingId: string;
  onVerified: () => void;
  onCloseScanner: () => void;
}

/**
 * ViewModel hook for Driver arrival verification (`DriverCheckInCard`).
 * Owns OTP input state, validation, API submission via `checkInService`,
 * and error/notice messaging so the UI component remains purely presentational.
 */
export function useDriverCheckIn({
  bookingId,
  onVerified,
  onCloseScanner,
}: UseDriverCheckInOptions) {
  const showNotice = useUiStore((s) => s.showNotice);
  const [otpInput, setOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitVerification = async (payload: { pin?: string; qrToken?: string }) => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await checkInService.verifyArrival(bookingId, payload);
      setOtpInput('');
      showNotice(MESSAGES.bookings.VERIFY_SUCCESS_NOTICE, NOTICE_TONES.SUCCESS);
      onVerified();
    } catch (error) {
      const msg =
        error instanceof AppApiError
          ? error.userMessage
          : MESSAGES.bookings.VERIFY_CODE_MISMATCH_ERROR;
      setErrorMessage(msg);
      showNotice(msg, NOTICE_TONES.ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  /** Sanitizes OTP input to digits only and clears any prior error message. */
  const handleOtpChange = (rawText: string) => {
    setOtpInput(stripNonDigits(rawText, CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH));
    if (errorMessage) setErrorMessage(null);
  };

  /** Validates 6-digit length and submits the typed OTP to the check-in API. */
  const handleOtpSubmit = () => {
    const clean = stripNonDigits(otpInput, CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH);
    if (clean.length !== CHECK_IN_CHALLENGE_DEFAULTS.OTP_LENGTH) {
      setErrorMessage(MESSAGES.bookings.VERIFY_INVALID_OTP_LENGTH);
      return;
    }
    void submitVerification({ pin: clean });
  };

  /** Closes the camera modal and submits the scanned QR token to the check-in API. */
  const handleQrScanned = (rawQr: string) => {
    onCloseScanner();
    void submitVerification({ qrToken: rawQr });
  };

  /** `__DEV__`-only shortcut to simulate scanning the owner's active QR in Expo Go / simulators. */
  const handleSimulateScan = () => {
    if (!__DEV__) return;
    const simulatedQr = checkInService.getDevSimulatedQrToken(bookingId);
    onCloseScanner();
    void submitVerification({
      qrToken:
        simulatedQr ??
        `${CHECK_IN_CHALLENGE_DEFAULTS.QR_SCHEME}?b=${bookingId}&n=DEV&exp=0&sig=0`,
    });
  };

  return {
    otpInput,
    submitting,
    errorMessage,
    handleOtpChange,
    handleOtpSubmit,
    handleQrScanned,
    handleSimulateScan,
  };
}
