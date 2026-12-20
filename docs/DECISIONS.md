# ParkEZ — Architecture & Teamwork Decision Log

A shared log for all developers and AI coding agents. Add a new entry at the top whenever a PR establishes or changes a convention.

---

## 2026-12-18 — Module 1 Theme Tokens & Onboarding Color Cleanup
- **Author / Teammate:** Aditya Pachupate
- **Decision:** Kept the lime-green (`#AAF466`) + `Manrope`/`DMSans` palette in `mobile/src/constants/theme.ts` and added the `MIGRATION_PLAN.md` semantic tokens (`cobalt`, `marine`, `alabaster`, `canvas`, `sage`, `terra`, `line`, `softBlue`, `mapGround`, `mapRoad`), `Radii` (`card: 20`), and `TabularNums`. Replaced hardcoded `#040404` in `mobile/src/app/onboarding/index.tsx` with `Colors.light.text`.
- **Why:** Preserves the new mobile UI direction while giving all upcoming modules the full semantic token set without breaking existing onboarding screens.
- **Take Care Of:** Always read colors from `useTheme()` / `Colors` in `theme.ts`. Only `theme.ts` and `mobile/app.json` (splash/adaptive icon) should contain palette hex values.

## 2026-12-18 — Mobile Onboarding & Design System Setup (PR #3)
- **Author / Teammate:** Suraj Malkar
- **Decision:** Updated `mobile/src/constants/theme.ts` to lime-green (`#AAF466`), added `@expo-google-fonts/manrope` (`Manrope` + `DMSans`), updated `mobile/src/app/onboarding/` and `(tabs)/`, and standardized on `mobile/bun.lock` (removed `package-lock.json`).
- **Why:** Establishes the visual direction for mobile onboarding and keeps a single lockfile (`bun.lock`).
- **Take Care Of:** Do not commit `package-lock.json` (use `bun install` or `npm install --no-package-lock`).

## 2026-12-18 — Module 1 Foundation: Types, Constants & Pure Logic (PR #2)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Added `admin` to `Role` in `mobile/src/types/domain.ts` (with placeholder tabs in `ROLE_TABS.admin`).
  - Renamed spot rate fields to `<vehicleType><Time>Rate` (`carHourlyRate`, `bikeHourlyRate`, and optional `carDailyRate?`, `bikeDailyRate?`, `carMonthlyRate?`, `bikeMonthlyRate?`, `carYearlyRate?`, `bikeYearlyRate?`).
  - Renamed commercial bay quota fields to `carTotalBays`, `carOccupiedBays`, `bikeTotalBays`, `bikeOccupiedBays` (and `carAvailableBays`, `bikeAvailableBays` on `PublicSpotDTO`).
  - Centralized messages and `resolveApiErrorMessage()` in `mobile/src/constants/messages.ts` with dynamic formatters (e.g., `PIN_LOCKED_OUT(retryAfterSeconds?)`, `OTP_RESEND_WAIT(seconds)`).
  - Configured `jest-expo` + `@react-native/jest-preset` and `"types": ["jest"]` in `mobile/tsconfig.json`; ported all tests to `mobile/src/utils/__tests__/parkezModel.test.ts` (8/8 passing).
- **Why:** Explicit naming prevents confusing bay counts with prices; optional extended rates let owners offer hourly-only parking while `getSpotRate()` falls back to MVP multipliers; centralized `resolveApiErrorMessage()` handles offline + dynamic server `Retry-After` errors consistently.
- **Take Care Of:** Do not re-add `CHECK_IN_PIN` or mock arrays to `constants/`; keep mocks strictly in `services/__mocks__/mockData.ts` (Module 2). Keep `calculateCashTotal()` as preview-only (backend owns the final settlement ledger).
