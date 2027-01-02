# PullOver — Architecture & Teamwork Decision Log

A shared log for all developers and AI coding agents. Add a new entry at the top whenever a PR establishes or changes a convention.

---

## 2027-01-02 — Shared `useLiquidPill` Hook Refactor & Native Stack Transition Lessons
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Extracted the duplicated Reanimated liquid-pill physics shared by [`FloatingTabBar.tsx`](../mobile/src/components/FloatingTabBar.tsx) and [`LiquidSegmentedControl.tsx`](../mobile/src/components/LiquidSegmentedControl.tsx) into a single shared hook [`use-liquid-pill.ts`](../mobile/src/hooks/use-liquid-pill.ts) (`useLiquidPill`, `LIQUID_PILL_SPRING`, and pure `computeLiquidStretch(distance)`), removing ~115 lines of duplicated shared-value/effect boilerplate.
  - Added Jest unit tests in [`use-liquid-pill.test.ts`](../mobile/src/hooks/__tests__/use-liquid-pill.test.ts) covering zero-distance neutral scaling, distance-scaled stretch/squish, and safe visual clamping.
  - **Documented Cross-Route Morph Constraint (Android Native Stack):** Recorded why we intentionally reverted the JS `measureInWindow` overlay experiment for `Explore -> SpotDetails` and kept standard Expo Router stack transitions for now: on Android `react-native-screens` (`NativeStack`), `measureInWindow` coordinates differ from root overlay coordinates by the status-bar inset, `animation: 'none'` causes a pop flash, and Android's system swipe-back gesture bypasses JS back handlers. Future shared-element transitions should either use native Reanimated shared element transitions once stable on our Expo SDK / dev-build target, or an in-screen sheet/modal container rather than cross-fragment JS coordinate overlays.
- **Why:** Keeps PullOver's tactile 60fps liquid navigation physics in one testable place (single source of truth, React Compiler safe with zero ref reads during render) and prevents teammates from hitting the same Android Native Stack coordinate/back-gesture pitfalls.
- **Take Care Of:** Tune `LIQUID_PILL_SPRING` or `computeLiquidStretch` in `mobile/src/hooks/use-liquid-pill.ts` to adjust app-wide tab/segment fluidity in one place. Always pass `activeIndex: -1` when a tab group is displaying a hidden sub-route (`href: null`) so the pill stays parked cleanly on its last visible tab.

## 2026-12-31 — App-Wide Liquid Sliding Pill Navigation (`FloatingTabBar` & `LiquidSegmentedControl`) + `SpotCard` Web Fix
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Upgraded [`FloatingTabBar.tsx`](../mobile/src/components/FloatingTabBar.tsx) with a 60fps `react-native-reanimated` **Liquid Sliding Pill** indicator (spring glide + distance-scaled horizontal stretch / vertical squish + focused icon spring lift, respecting `useReducedMotion()`) across all 3 role workspaces (Driver, Private Space Owner, Commercial Lot).
  - Created reusable design-system primitive [`LiquidSegmentedControl.tsx`](../mobile/src/components/LiquidSegmentedControl.tsx) supporting labels, optional icons, optional count badges, compact mode, and `surface`/`secondary` track tones with the same Reanimated liquid pill physics.
  - Wired `LiquidSegmentedControl` across all 7 segmented tab/toggle bars: `BookingsScreen` (`Active`/`Completed`/`Cancelled`), `ExploreScreen` (`List`/`Map`), `HostAnalyticsScreen` (`All Months`/`Monthly View`), `ParkingLogScreen` (`All`/`Car`/`Bike`), `MyRatingScreen` (`Ratings Taken`/`Ratings Given`), `HostPublicProfileScreen` (`Ratings Taken`/`Ratings Given`), and `SettingsScreen` (`System`/`Light`/`Dark`).
  - Fixed the React Native Web nested `<button>` DOM error in [`SpotCard.tsx`](../mobile/src/modules/explore/components/SpotCard.tsx) by rendering the card body `Pressable` and favourite heart `Pressable` as siblings inside a non-interactive `<Card>`.
- **Why:** Gives the entire app consistent, fluid 60fps tactile navigation without duplicating animation logic across screens, and resolves React 19 Web hydration/nesting errors on Explore cards.
- **Take Care Of:** Use `<LiquidSegmentedControl>` from `@/components/LiquidSegmentedControl` for any new segmented tab bar or mode switcher rather than building static `Pressable` rows. Never nest a `<Pressable accessibilityRole="button">` inside another `<Pressable accessibilityRole="button">`.

## 2026-12-31 — Private Space Owner Analytics (`/(homeowner)/analytics`) & Driver Listing Feedback Privacy
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Built a modular Private Space Owner **Earnings & Occupancy Analytics** feature accessible from [`HomeProfileScreen.tsx`](../mobile/src/modules/profile/screens/HomeProfileScreen.tsx) via hidden tab route [`(homeowner)/analytics.tsx`](../mobile/src/app/(homeowner)/analytics.tsx) (`href: null` in `(homeowner)/_layout.tsx` so it inherits the Personal-scope auth guard without adding a 5th bottom tab):
    - **API & Security:** Added session-scoped `GET /api/v1/host/analytics` (`ENDPOINTS.HOST.ANALYTICS`, no client-supplied ownerId to prevent IDOR), `HostAnalyticsDTO` / `HostMonthlyAnalyticsDTO` / `HostWeeklyEarningDTO` in `TypesApi.ts` (strictly aggregated non-PII counters), runtime Zod response validation (`hostAnalyticsSchema` in `ConstantsValidation.ts` parsed inside `hostService.getHostAnalytics()`), and `__DEV__` mock data in `hostMockHandler.ts`.
    - **Pure Utils & ViewModel Hook:** Separated pure calculations into [`hostAnalytics.ts`](../mobile/src/utils/hostAnalytics.ts) (`computeOccupancyPercent`, `summarizeAnalyticsOverview`, `getPeakWeek`, `computeBarRatio`) and TanStack Query + mode/month state into [`useHostAnalytics.ts`](../mobile/src/modules/homeowner/hooks/useHostAnalytics.ts).
    - **Focused UI Components & Screen:** Built [`AnalyticsBarChart.tsx`](../mobile/src/modules/homeowner/components/AnalyticsBarChart.tsx), [`AnalyticsMonthCard.tsx`](../mobile/src/modules/homeowner/components/AnalyticsMonthCard.tsx), and [`HostAnalyticsScreen.tsx`](../mobile/src/modules/homeowner/screens/HostAnalyticsScreen.tsx) with **All Months** overview (total cash, occupancy %, times occupied, empty days, monthly bar chart) and **Monthly View** drill-down (week-by-week cash earnings bar chart & rows + peak week highlight).
  - **Driver Listing Feedback Privacy:** Updated [`PublicProfileScreen.tsx`](../mobile/src/modules/explore/screens/PublicProfileScreen.tsx) and [`HostPublicProfileScreen.tsx`](../mobile/src/modules/profile/screens/HostPublicProfileScreen.tsx) so drivers inspecting a listing can **only** view feedback received by the owner/spot (`taken`) and can never view feedback the owner gave to other drivers (`given`).
  - Added Jest tests in [`hostAnalytics.test.ts`](../mobile/src/utils/__tests__/hostAnalytics.test.ts) covering calculations and Zod payload rejection.
- **Why:** Gives Private Space Owners clear monthly and weekly cash/occupancy visibility with strict session scoping, zero driver PII, and runtime schema validation, while protecting driver privacy on public listing profiles.
- **Take Care Of:** Keep `GET /api/v1/host/analytics` derived solely from the authenticated JWT session on the backend (never accept a query `hostId`), and keep `PublicProfileScreen` locked to received feedback (`taken`) when viewed by drivers.

## 2026-12-31 — Module 4C: Driver Explore Query Migration, Opaque Filter Sheet, Map Preview, Public Profile & No-Phone Privacy Rule
- **Author / Teammate:** Suraj
- **Decision:**
  - **Privacy Rule (No User Phone Exchange in Explore):** Removed phone numbers and `Call` buttons from Explore (`SpotCard`, `SpotDetailsScreen`, `PublicProfileScreen`, and `spotsMockHandler` public spot payloads). Drivers cannot view or exchange phone numbers in Explore or Explore's Public Profile.
  - **TanStack Query Migration (`modules/explore/hooks/useExplore.ts`):** Added `useSpotsQuery`, `useSpotDetailQuery`, `useHostPublicProfileQuery`, `useSpotReviewsQuery`, and `useExploreVehiclesQuery` (sharing the `['vehicles']` cache key without cross-module imports), backed by `__DEV__`-only [`spotsMockHandler.ts`](../mobile/src/services/__mocks__/handlers/spotsMockHandler.ts) registered in `devMockHandler.ts` for `GET /api/v1/spots`, `GET /api/v1/spots/:id`, commercial lot profiles, and `spotId`-scoped `GET /api/v1/reviews`.
  - **Opaque Filter Bottom Sheet (`B2`, `modules/explore/components/FilterBottomSheet.tsx`):** Built a solid opaque (`theme.surface`) `@gorhom/bottom-sheet` filter sheet wired to `useExploreFilterStore` (vehicle type, parking type, area, radius, empty now, amenities, price display duration) with active filter count badge on `ExploreScreen`.
  - **Interactive Map Preview (`modules/explore/components/ExploreMapView.tsx`):** Added an Expo Go & Web-safe visual map preview plotting clickable price-pill pins by `latitude`/`longitude` with a selected-spot preview card (ready to swap for native `react-native-maps` `<MapView>` once Google Maps API keys & dev builds are configured).
  - **SpotDetailsScreen & PublicProfileScreen (`B3`, `B11`/`C6`/`D5`):** Upgraded `SpotDetailsScreen` to TanStack Query with Loading/Error/Retry states, Quick-Add Vehicle prompt (`/vehicle/form?returnTo=/spot/${spot.id}`), and a **View profile** CTA routing to `/host/[id]?spotId=...&spotType=...`. Updated `mobile/src/app/host/[id].tsx` so Explore routes (`spotType` present) render `PublicProfileScreen` (no phone numbers, supports Home two-way & Commercial one-way reviews) while host self-preview (`/host/me`) continues rendering `HostPublicProfileScreen`.
  - **Generic `filterSpots` & Unit Tests:** Made `filterSpots<T extends ParkingSpot>` generic in `mobile/src/utils/spotFilters.ts` and added Jest unit tests in `mobile/src/modules/explore/__tests__/explore.test.ts`.
- **Why:** Completes Module 4C on production TanStack Query + service contracts without requiring a Google Maps API key during Expo Go development, enforces user phone privacy in Explore, and integrates cleanly with Sudhanshu's modular `services/__mocks__/handlers/` architecture and Module 4D/4F routes.
- **Take Care Of:** Keep new Explore mock endpoints inside `services/__mocks__/handlers/spotsMockHandler.ts`. Never display user phone numbers or add `Call` buttons in Explore screens. Once Module 5A creates `/booking/summary` (`B6`), replace the safe preview `Alert` in `SpotDetailsScreen.tsx`'s `handleReserve` with `router.push('/booking/summary?spotId=...')`.

## 2026-12-30 — Layer Separation & Modular Cleanup (`Sudhanshu-Codebase-Cleanup`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Created separate branch `Sudhanshu-Codebase-Cleanup` off `Sudhanshu-CheckIn-Verification` (`9e78c7c`) so the cleanup can be reviewed or purged independently without losing any verification work.
  - **Separated API, Simulated Backend/Redis, and Frontend layers cleanly:**
    - Added [`checkin.service.ts`](../mobile/src/services/checkin.service.ts) (`generateCode`, `verifyArrival`, `__DEV__`-only `getDevSimulatedQrToken`) as the dedicated REST client facade for dynamic QR + 6-digit OTP verification.
    - Split the monolithic `devMockHandler.ts` into domain-scoped simulated backend handlers under [`mobile/src/services/__mocks__/handlers/`](../mobile/src/services/__mocks__/handlers/): `authMockHandler.ts`, `vehiclesMockHandler.ts`, `hostMockHandler.ts`, and `checkInRedisMockHandler.ts` (which owns all server-side OTP/QR creation, signature verification, 5-min Redis TTL simulation, and 5-attempt lockout), turning [`devMockHandler.ts`](../mobile/src/services/__mocks__/devMockHandler.ts) into a thin 68-line router.
    - Replaced mixed `utils/checkInChallenge.ts` with pure frontend-only [`checkInFormatters.ts`](../mobile/src/utils/checkInFormatters.ts) (`formatOtpGroups`, `getCheckInRemainingSeconds`, `parseCheckInQrPayload`) — zero OTP generation or signature logic in frontend `utils/`.
    - Extracted [`useDriverCheckIn.ts`](../mobile/src/modules/booking/hooks/useDriverCheckIn.ts) ViewModel hook so [`DriverCheckInCard.tsx`](../mobile/src/modules/booking/components/DriverCheckInCard.tsx) stays purely presentational with zero direct service or `__mocks__` imports.
    - Kept global domain constants in `src/constants/ConstantsDomain.ts` and file-local implementation constants (`NONCE_ALPHABET`, `DEFAULT_NONCE_LENGTH`, `DEV_DEMO_OTP`, `STAR_LEVELS`, etc.) inside their respective files.
- **Why:** Eliminates the 760-line mock-handler monolith, keeps simulated backend/Redis logic strictly inside `services/__mocks__/handlers/` for easy deletion once the Node/Redis backend ships, and enforces strict MVVM + layer boundaries across `app/` → `modules/` → `hooks/` → `services/` → `__mocks__/`.
- **Take Care Of:** Add any new `__DEV__` mock endpoints to the matching domain file under `mobile/src/services/__mocks__/handlers/` rather than bloating `devMockHandler.ts`. Keep UI components in `modules/*/components/` free of direct `apiClient` or `__mocks__` imports.

## 2026-12-30 — On-Demand Parking Arrival Verification (Custom Free QR + 6-Digit OTP, 5-Min Redis TTL) (`Sudhanshu-CheckIn-Verification`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Created branch `Sudhanshu-CheckIn-Verification` and built a 100% free, zero-paid-API arrival verification layer for private parking bookings:
    - Pure TypeScript generator & verifier in [`checkInChallenge.ts`](../mobile/src/utils/checkInChallenge.ts): generates a 6-digit numeric OTP + unique signed `pullover://checkin/v1` QR payload (omitting plaintext OTP from the QR URL) with a 5-minute TTL (`CHECK_IN_CHALLENGE_DEFAULTS` in `ConstantsDomain.ts`).
    - Added `CheckInChallengeDTO` (`TypesApi.ts`), `ENDPOINTS.BOOKINGS.CHECK_IN_CODE` (`ConstantsApi.ts`, `endpoints.ts`), `bookingsService.generateCheckInCode(bookingId)`, and an in-memory Redis-TTL simulation in `devMockHandler.ts` (one-time eviction on success, 5-minute expiry check, and 5-attempt `PIN_LOCKED_OUT` `429` lockout).
    - Built Private Space Owner Booking Verification screen (`C4`) [`HostBookingVerifyScreen.tsx`](../mobile/src/modules/homeowner/screens/HostBookingVerifyScreen.tsx) + hidden tab route [`(homeowner)/booking-verify.tsx`](../mobile/src/app/(homeowner)/booking-verify.tsx) (`href: null` in `(homeowner)/_layout.tsx`) opened after accepting a request or tapping a stay card on `HomeDashboardScreen`. Codes are **never** pre-generated—only created when the owner taps **Verify Booking** on driver arrival, showing the 6-digit OTP at the top, `QRCodeDisplay` below, a 5:00 server-clock-synced countdown, and **Regenerate**.
    - Built Driver-side [`QrScannerModal.tsx`](../mobile/src/modules/booking/components/QrScannerModal.tsx) (live `expo-camera` `CameraView` + `__DEV__` Simulate Scan button) and [`DriverCheckInCard.tsx`](../mobile/src/modules/booking/components/DriverCheckInCard.tsx) wired into [`BookingDetailsScreen.tsx`](../mobile/src/modules/booking/screens/BookingDetailsScreen.tsx) so `CONFIRMED` bookings require scanning the owner's QR or entering the 6-digit OTP to start the live session timer.
    - Added Jest unit tests in [`checkInChallenge.test.ts`](../mobile/src/utils/__tests__/checkInChallenge.test.ts) covering OTP/QR generation, tampering/expiry rejection, one-time Redis eviction, and 5-attempt lockout.
- **Why:** Prevents drivers from self-starting sessions without physically arriving at the private driveway, keeps Redis TTL storage short-lived by generating codes strictly on arrival, and avoids any paid QR/OTP third-party APIs.
- **Take Care Of:** When the Node/Redis backend ships, replace `computeCheckInSignature` with server-side HMAC-SHA256 and store `CheckInChallengeDTO` in Redis with `SETEX booking:checkin:<bookingId> 300 <json>` using the exact same `POST /api/v1/bookings/:id/check-in-code` and `POST /api/v1/bookings/:id/check-in` contracts.

## 2026-12-30 — Private Space Owner Profile Tab, Public Profile (`C6`), Ratings Taken/Given (`E4`) & Gov ID Verification (`E1`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Built dedicated Private Space Owner Profile tab [`HomeProfileScreen.tsx`](../mobile/src/modules/profile/screens/HomeProfileScreen.tsx) wired via [`(homeowner)/home-profile.tsx`](../mobile/src/app/(homeowner)/home-profile.tsx) with identity/bio card, host trust & reliability badges (cancellation reliability, response speed, acceptance rate, Gov ID status), "Preview Public Profile" CTA (`/host/me`), 100% Cash-at-Spot free hosting banner, host operational shortcuts (Incoming Requests, My Space & Pricing, Parking Log, Ratings, Gov ID Verification, Terms, Help, Settings), and Personal-scope role switching.
  - Built Private Space Owner Public Profile (`C6`) [`HostPublicProfileScreen.tsx`](../mobile/src/modules/profile/screens/HostPublicProfileScreen.tsx) + TanStack Query hooks (`useHostPublicProfile.ts`) + thin route [`app/host/[id].tsx`](../mobile/src/app/host/%5Bid%5D.tsx) featuring upfront phone & `tel:` Call CTA, bio, response/cancellation badges, listed space summary, and sortable Ratings Taken vs. Ratings Given while strictly enforcing the Owner rating-only rule (no written comments rendered for `RATING_DIRECTIONS.HOST`).
  - Upgraded [`EditProfileScreen.tsx`](../mobile/src/modules/profile/screens/EditProfileScreen.tsx) with a 140-character Short Bio field (persisted to `useAppStore` and `StoredAuthUser`), upgraded [`MyRatingScreen.tsx`](../mobile/src/modules/profile/screens/MyRatingScreen.tsx) (`E4`) with Ratings Taken vs. Ratings Given tabs, and wired [`SettingsScreen.tsx`](../mobile/src/modules/profile/screens/SettingsScreen.tsx) Gov ID row to `/profile/verify`.
  - Built Gov ID Verification (`E1`) [`VerifyIdScreen.tsx`](../mobile/src/modules/profile/screens/VerifyIdScreen.tsx) + [`app/profile/verify.tsx`](../mobile/src/app/profile/verify.tsx) + [`verifications.service.ts`](../mobile/src/services/verifications.service.ts) uploading Aadhaar/DL/Passport front, back, and selfie images via `uploadsService.uploadPhotoWithPresign(..., UPLOAD_PURPOSES.GOV_ID)` with `expo-image` `cachePolicy="none"` so Gov ID photos are never disk-cached or stored in MMKV.
  - Added `RATING_TABS`, `GOV_ID_DOC_TYPES`, `VERIFICATION_STATUS`, `CANCELLATION_RELIABILITY`, and `PROFILE_BIO_MAX_LENGTH` in `ConstantsDomain.ts`, corresponding types/DTOs in `TypesDomain.ts`/`TypesApi.ts`, centralized copy in `ConstantsMessages.ts`, `__DEV__` mock responders (`GET /hosts/:id/public`, `GET /reviews`, `POST /users/me/verifications`) in `devMockHandler.ts`, and expanded Jest coverage in `profile.test.ts`.
- **Why:** Gives Private Space Owners a purpose-built Profile workspace free of driver-only clutter (Favourites / card forms), delivers the `C6` Public Profile and `E1`/`E4` trust & verification screens, and keeps Gov ID PII out of disk caches and MMKV.
- **Take Care Of:** Keep `cachePolicy="none"` on Gov ID previews and never persist Gov ID URIs to `MMKV` or `SecureStore`. When `SpotDetailsScreen` (Module 4C) adds the Host Profile link, route directly to `/host/<hostId>` to open `HostPublicProfileScreen`.

## 2026-12-30 — Module 4D: Private Space Owner Operations (`modules/homeowner/`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Built `mobile/src/modules/homeowner/` with 4 screens (`HomeDashboardScreen.tsx`, `IncomingRequestsScreen.tsx`, `HomeSpaceScreen.tsx`, `ParkingLogScreen.tsx`), 2 reusable components (`IncomingRequestCard.tsx`, `ParkingLogRow.tsx`), TanStack Query hooks (`useHomeowner.ts`), server-clock-aware 15-minute request countdown (`useRequestCountdown.ts`), and Jest unit tests (`__tests__/homeowner.test.ts`).
  - Added `mobile/src/services/uploads.service.ts` (`presignUpload`, `uploadPhotoWithPresign`) plus `PresignUploadInput`/`PresignUploadResponse` DTOs in `TypesApi.ts` and `UPLOAD_PURPOSES`/`HOST_SPACE_MAX_PHOTOS` in `ConstantsDomain.ts` so `HomeSpaceScreen` uploads driveway photos picked via `expo-image-picker` through `POST /uploads/presign`.
  - Added `homeSpaceFormSchema` and rate validators to `ConstantsValidation.ts`, centralized all homeowner copy in `ConstantsMessages.ts` (`MESSAGES.homeowner`), and extended `__DEV__`-only `devMockHandler.ts` with host dashboard, availability toggle, space save, booking accept/decline, filtered logs, CSV export, and presign upload responders.
  - Wired thin Expo Router route wrappers in `mobile/src/app/(homeowner)/` (`home-dashboard.tsx`, `incoming-requests.tsx`, `space.tsx`, `home-log.tsx`) and registered `incoming-requests` with `href: null` in `(homeowner)/_layout.tsx` so it inherits the Personal-scope auth guard without adding a 5th bottom tab.
- **Why:** Completes Module 4D (`C1`, `C2`, `C3`, `C5`/`C7`) on TanStack Query + `react-hook-form` + `zod` with optimistic Empty/Occupied toggling, background-resilient 15-minute countdowns, cash-only rates, and pre-signed photo uploads while keeping `(homeowner)/` route files thin and `devMockHandler.ts` strictly `__DEV__`-gated.
- **Take Care Of:** Keep `uploadsService.uploadPhotoWithPresign` as the shared direct-to-storage upload helper when wiring `VerifyIdScreen` (`E1`) and `ReportIssueModal` (`E7`). Keep `incoming-requests` hidden (`href: null`) in `(homeowner)/_layout.tsx` so `FloatingTabBar` stays locked to 4 tabs.

## 2026-12-28 — Theme-Aware Booking Timer Palette & Card/Details Consistency
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Added semantic `timer*` tokens (`timerBg`, `timerBorder`, `timerAccent`, `timerProgress`, `timerText`, `timerMuted`, `timerTrack`) to `mobile/src/constants/ConstantsTheme.ts`.
  - **Live Sessions (`ACTIVE`):** Soft mint-lime scheme in Light Mode (`#F3FCEB` surface, `#C8F1A0` border, `#14532D` timer digits, `#16A34A` progress fill) and original dark surface + electric lime accent (`#141414` / `#AAF466`) in Dark Mode.
  - **Confirmed / Pending (`CONFIRMED` / `PENDING`):** Neutral grey scheme (`theme.buttonSecondary` surface, `theme.backgroundElement` border/track, `theme.text` digits) applied consistently across **both** `BookingCard.tsx` (My Bookings list) and `BookingDetailsScreen.tsx` (Booking Details hero).
  - **Overstay:** Uses `theme.dangerBg` / `theme.dangerBorder` / `theme.danger` consistently across both screens.
- **Why:** Fixes the Light Mode mismatch where tapping a grey Confirmed card on My Bookings opened a solid black/lime timer in Booking Details, while keeping Live Sessions visually clean in Light Mode and preserving the high-contrast dark/lime aesthetic in Dark Mode.
- **Take Care Of:** Always read live-session timer colors from `theme.timer*` tokens in `ConstantsTheme.ts` and keep `BookingCard.tsx` and `BookingDetailsScreen.tsx` in visual parity for `ACTIVE` vs `CONFIRMED`/`PENDING` states.

## 2026-12-28 — Expo Go Orphaned-Token Hydration Fix & Safe `GO_BACK` Fallback
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Updated `useAuthStore.hydrate()` in `mobile/src/store/auth.store.ts` to require **both** an auth token (`SecureStore`) and persisted user metadata (`appStorage.getAuthUser()`). If a token exists without a stored user (e.g., on Expo Go where `SecureStore` persists across reloads while the in-memory MMKV fallback wipes), `hydrate()` clears the orphaned tokens and resets to unauthenticated so launch starts cleanly at `/onboarding`.
  - Updated `ScreenHeader.tsx`, `CommercialLoginScreen.tsx`, and `OtpScreen.tsx` to check `router.canGoBack()` before calling `router.back()`, falling back to `router.replace('/onboarding')` when opened as the root of a navigation stack.
  - Added regression test in `mobile/src/store/__tests__/stores.test.ts`.
- **Why:** Fixes Expo Go reloading directly into `/onboarding/terms` (skipping Welcome/Login) and prevents `The action 'GO_BACK' was not handled by any navigator` when pressing Back on a redirected root screen.
- **Take Care Of:** Always guard `router.back()` with `router.canGoBack()` on screens reachable via `<Redirect>` or `router.replace()`.

## 2026-12-28 — Strict Credential Isolation Between Personal & Commercial Portals (`Commercial-Page`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Added `ACCOUNT_SCOPES` (`personal` vs `commercial`) in `ConstantsDomain.ts`, `AccountScope` in `TypesDomain.ts`, `PERSONAL_SWITCHABLE_ROLES` (`driver`, `homeowner`) in `ConstantsAppConfig.ts`, `STORAGE_KEYS.ACCOUNT_SCOPE` in `ConstantsStorageKeys.ts`, and persisted `accountScope` in `storage.service.ts` + `useAuthStore` (set on OTP login in `authService.verifyPhoneOtp`, reset on `signOut`).
  - **Zero cross-portal switching in-place:**
    - Sessions logged in via **Commercial credentials** (`ACCOUNT_SCOPES.COMMERCIAL`) are locked to Commercial Lot Owner and **cannot** switch directly into Driver or Private Space Owner mode — attempting to switch signs out (`authService.logout()`) and routes directly to Personal Login (`/onboarding/phone`).
    - Sessions logged in via **Personal credentials** (`ACCOUNT_SCOPES.PERSONAL`) can switch freely between Driver and Private Space Owner, but **cannot** switch directly into Commercial Lot Owner — attempting to switch signs out and routes directly to Commercial Partner Login (`/onboarding/commercial-login`).
  - Restricted `RoleSelectionScreen.tsx` (`/onboarding/roles`) to Personal roles (`Driver / Rider` and `Private Space Owner`) with a dedicated sign-out link to `/onboarding/commercial-login`.
  - Enforced hard `accountScope` layout guards across **all three** route groups: `(driver)/_layout.tsx`, `(homeowner)/_layout.tsx`, `(commercial)/_layout.tsx`, plus `app/index.tsx`, `RoleSwitcherScreen.tsx`, and `ProfileScreen.tsx`.
  - Added unit tests in `stores.test.ts` and `auth.service.test.ts` covering `accountScope` persistence, hydration, OTP scope isolation, and logout reset.
- **Why:** Prevents commercial operator accounts from mixing into personal Driver/Private Space Owner sessions (and vice versa), ensuring clean authentication boundaries, billing/subscription separation, and explicit re-authentication when changing account types.
- **Take Care Of:** Keep `accountScope` synced with backend JWT claims / account type once production authentication & authorization replace the local dev mock handler. Never bypass `(driver|homeowner|commercial)/_layout.tsx` scope guards.

## 2026-12-28 — Dedicated Commercial Partner Login, Detailed Commercial Terms & Mandatory Subscription Gate (`Commercial-Page`)
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Created branch `Commercial-Page` and split Commercial Parking Space Owner authentication into a dedicated flow while keeping Driver & Private Space Owner login unchanged on `/onboarding/phone`.
  - Added `CommercialLoginScreen.tsx` (`/onboarding/commercial-login`) and a Commercial Partner Portal entry CTA on `WelcomeScreen.tsx`; updated `OtpScreen.tsx` to honor an optional `flow=commercial` param routing commercial partners to `/onboarding/commercial-terms` (and updated `RoleSelectionScreen.tsx` to also route `ROLES.COMMERCIAL` through `/onboarding/commercial-terms`).
  - Added 7 detailed operator clauses (`COMMERCIAL_ONBOARDING_TERMS`) in `ConstantsAppConfig.ts` and `CommercialTermsScreen.tsx` (`/onboarding/commercial-terms`) covering Dedicated PullOver Quota SLAs, Cash-Only Locked Rates, Mandatory Subscription Access, Gate QR/PIN Logging, Facility Clearances & Permits, Upfront Gate Phone Support (No In-App Chat), and 24-Hour Dispute Standing.
  - Added persisted `hasCommercialSubscription` state (`STORAGE_KEYS.COMMERCIAL_SUBSCRIPTION` in `ConstantsStorageKeys.ts`, `appStorage.getCommercialSubscription/setCommercialSubscription` in `storage.service.ts`, `useAuthStore.hasCommercialSubscription/setCommercialSubscription` in `auth.store.ts`, and `authService.activateSubscription()` syncing it on activation; cleared on `signOut()`).
  - Upgraded `SubscriptionScreen.tsx` (`/onboarding/subscription`) into a strict **Yes / No** dev & testing subscription gate ("Do you have an active commercial subscription?"): selecting **Yes** activates the subscription and unlocks `(commercial)` tabs; selecting **No** locks access with zero bypass/workaround and offers Sign Out.
  - Enforced hard layout/navigation guards in `mobile/src/app/(commercial)/_layout.tsx`, `mobile/src/app/index.tsx`, `RoleSwitcherScreen.tsx`, and `ProfileScreen.tsx` so unsubscribed accounts can never access any `(commercial)` tab (`Lot Dashboard`, `Lot Setup & Quota`, `Parking Log`, `Profile & Settings`).
  - Added centralized commercial onboarding & tab subtitle copy in `ConstantsMessages.ts` and unit tests in `stores.test.ts` and `auth.service.test.ts`.
- **Why:** Commercial lot operators have stricter legal/operational SLAs (dedicated bay quotas, gate verification, mandatory subscription) than Drivers or Private Space Owners. Separating commercial onboarding and guarding `(commercial)/_layout.tsx` ensures zero unauthorized access to commercial tabs while keeping local dev/testing simple via a Yes/No toggle until production billing authentication and authorization are wired.
- **Take Care Of:** Replace the dev/testing Yes/No prompt in `SubscriptionScreen.tsx` with real backend subscription verification & billing auth before production release, while keeping the `(commercial)/_layout.tsx` and `app/index.tsx` subscription guards strictly enforced.

## 2026-12-28 — Module 4A: Optional `ProfileSetupScreen` (`A7`)
- **Author / Teammate:** Suraj
- **Decision:** Added `mobile/src/modules/auth/screens/ProfileSetupScreen.tsx` and thin route `mobile/src/app/onboarding/profile-setup.tsx` (optional photo picker via `expo-image-picker`, 140-char bio input, **Save & Continue**, and **Skip for now**), added optional `bio?: string` to `UserProfileInfo` in `TypesDomain.ts`, added `PROFILE_SETUP_*` copy to `ConstantsMessages.ts`, and updated `RoleSelectionScreen.tsx` to route Driver and Private Space Owner through `/onboarding/profile-setup`.
- **Why:** Completes the remaining Module 4A UI screen (`A7`) from `MIGRATION_PLAN.md` while keeping signup fast and skippable.
- **Take Care Of:** Wire `ProfileSetupScreen`'s save action to the backend `/users/me` profile endpoint once backend profile APIs are connected.

## 2026-12-27 — Rename Homeowner Role Display Label to "Private Space Owner"
- **Author / Teammate:** Suraj
- **Decision:** Updated `ROLE_NAMES[ROLES.HOMEOWNER]` in `mobile/src/constants/ConstantsAppConfig.ts` from `'Homeowner'` to `'Private Space Owner'` while keeping the internal role key (`ROLES.HOMEOWNER = 'homeowner'`) and route/module folders unchanged.
- **Why:** "Homeowner" sounds like renting out a house rather than a private parking bay; renaming only the centralized display label updates Role Selection, Profile, Role Switcher, and Explore immediately without breaking backend DTOs or existing tests.
- **Take Care Of:** Keep reading role labels from `ROLE_NAMES` in `ConstantsAppConfig.ts` rather than hardcoding `'Homeowner'` in UI screens.

## 2026-12-25 — Frontend Design Audit Fixes & Skill Sync (`MIGRATION_PLAN.md`, `AGENTS.md`, `mobile/`)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Removed the direct `__mocks__/mockData.ts` import from `HelpScreen.tsx` by moving `HELP_FAQ_ITEMS` into `mobile/src/constants/ConstantsAppConfig.ts` (note: `app.store.ts` still imports `mockData.ts` fixtures for unmigrated prototype screens in `4C`/`4F`/`5A`, so full production exclusion cleanup remains until those screens migrate).
  - Moved `RoleSwitcherModal` UI out of `mobile/src/app/modals/role-switcher.tsx` into `mobile/src/modules/profile/screens/RoleSwitcherScreen.tsx` (leaving a 5-line route wrapper), added `AppErrorBoundary` + `onSyncServerTime` in `mobile/src/app/_layout.tsx`, removed unused template files (`themed-text.tsx`, `themed-view.tsx`, `ui/collapsible.tsx`), aligned `mobile/app.json` splash/adaptiveIcon colors to PullOver's `#AAF466`/`#040404` palette, and wired `ROLE_TABS` labels across `(driver|homeowner|commercial)/_layout.tsx`.
  - Centralized phone/OTP/card/UPI regexes (`VALIDATION_RULES`, `stripNonDigits`, `phoneFormSchema`, `otpFormSchema`) in `mobile/src/constants/ConstantsValidation.ts`, wired `PhoneScreen`, `OtpScreen`, `TermsScreen`, `RoleSelectionScreen`, and `SubscriptionScreen` to `authService` (backed by `__DEV__`-only handlers in `devMockHandler.ts`), replaced hardcoded strings in onboarding & Explore/SpotDetails with `MESSAGES.*`, virtualized `ExploreScreen` & `BookingsScreen` with `FlatList`, and made `ProfileScreen`'s My Bookings row driver-scoped.
  - Updated `AGENTS.md`, `mobile/AGENTS.md`, `frontend/AGENTS.md`, `.agents/skills/frontend-design-kb/SKILL.md`, `README.md`, and `docs/MIGRATION_PLAN.md` to align workflow docs, implemented route paths, verification commands, and `frontend/` vs `mobile/` gaps through Module 5C.
  - Hardened Module 1–4B compliance across `mobile/`: added missing JSDoc comments (`formatters.ts`, `spotFilters.ts`, `vehicleFit.ts`, `storage.service.ts`, UI primitives, and auth screens), centralized `OTP_LENGTH` / `OTP_RESEND_FALLBACK_SECONDS` (`ConstantsValidation.ts`) and `ROLE_CONTINUE_CTA` / `GO_BACK` (`ConstantsMessages.ts`), upgraded `ScreenHeader.tsx` and `VehiclesListScreen.tsx` interactive targets to `>= 44×44pt`, wired `Card.tsx` / `Pill.tsx` to `Radii.*` tokens, passed `resendAvailableAt` into `OtpScreen.tsx`, and added `accessibilityLabel` + `?returnTo=` redirect support to `VehicleFormScreen.tsx`.
  - Updated `SettingsScreen.tsx` logout/account-deletion handlers to call `authService.logout()` (clearing tokens and resetting `useRoleStore` cleanly, backed by `ENDPOINTS.AUTH.LOGOUT` in `devMockHandler.ts`) and added `useScreenOwnership` to `SubscriptionScreen.tsx`.
- **Why:** Resolves every structural, mock-bundling, validation, virtualization, and doc-drift issue found in the system design audit without creating unbuilt feature modules ahead of schedule.
- **Take Care Of:** Keep `devMockHandler.ts` as the sole `__DEV__` mock responder for `authService` & `vehiclesService` while Modules 4C/4F/5A migrate off `useAppStore`, and activate `.agents/skills/frontend-design-kb/SKILL.md` before building any upcoming Priority 4–5 module.

## 2026-12-25 — Frontend & Mobile Design Knowledge Base (`docs/FRONTEND_DESIGN_KB.md` & `frontend-design-kb` Skill)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Created [`docs/FRONTEND_DESIGN_KB.md`](./FRONTEND_DESIGN_KB.md) synthesizing all chapters of the four reference resources (*Frontend System Design / RADIO* from System Design Handbook, *Building Micro-Frontends* Ch. 1–10 by Luca Mezzalira, *Learning JavaScript Design Patterns* Ch. 1–15 by Addy Osmani, and *Responsible JavaScript* Ch. 1–7 by Jeremy Wagner), mapped directly to PullOver's `mobile/` (Expo React Native) and `frontend/` architecture.
  - Added workspace skill [`.agents/skills/frontend-design-kb/SKILL.md`](../.agents/skills/frontend-design-kb/SKILL.md) using progressive disclosure so agents automatically apply the knowledge base when designing, building, refactoring, or reviewing UI screens, state, data hooks, or performance.
  - Linked `docs/FRONTEND_DESIGN_KB.md` and `.agents/skills/frontend-design-kb/` in `AGENTS.md` and `README.md`.
- **Why:** Establishes a single, token-efficient reference covering system design (`RADIO`, state layering, normalization, WebSockets/real-time, `i18n`, virtualization), vertical-split modular boundaries & governance (zero cross-module imports, thin route shells, CI fitness functions, RFCs/ADRs, Strangler Fig), pragmatic JS/UI design patterns (Facade, Adapter, Mediator, Strategy, Flyweight, Best Options, MV* separation, anti-patterns), and budget-device performance/accessibility/security discipline across the team.
- **Take Care Of:** Keep `docs/FRONTEND_DESIGN_KB.md` as the canonical reference and `.agents/skills/frontend-design-kb/SKILL.md` concise; repository-specific rules in `AGENTS.md`, `mobile/AGENTS.md`, and `docs/MIGRATION_PLAN.md` always take precedence if a general web practice differs on Expo/React Native.

## 2026-12-25 — Module 4B: Driver Vehicles (TanStack Query + Zod Validation)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Created `mobile/src/constants/ConstantsValidation.ts` (`VALIDATION_RULES`, `VEHICLE_DEFAULT_DIMENSIONS`, `isPositiveDimension`, `positiveDimensionField`, `vehicleFormSchema`, `VehicleFormValues`) as the centralized home for Zod validation rules and reusable schemas.
  - Created `mobile/src/modules/vehicles/hooks/useVehicles.ts` (`VEHICLES_QUERY_KEY`, `buildVehicleFormDefaults`, `toVehiclePayload`, `useVehiclesQuery`, `useCreateVehicleMutation`, `useUpdateVehicleMutation`, `useDeleteVehicleMutation`) wired to `vehiclesService` + `useUiStore` notices.
  - Upgraded `VehiclesListScreen.tsx` (loading, error/retry, pull-to-refresh, empty states, deleted-active fallback sync, and Edit action) and `VehicleFormScreen.tsx` (`react-hook-form` + `zodResolver`, Add/Edit via `?id=`, and Delete confirmation), plus unit tests in `mobile/src/modules/vehicles/__tests__/vehicles.test.ts` and centralized copy in `ConstantsMessages.ts` (`MESSAGES.vehicles`).
- **Why:** Completes Module 4B using production server-state caching and schema validation while keeping `vehicles` decoupled from temporary `useAppStore.vehicles` (which remains only for unmigrated Explore/SpotDetails screens until Module 4C migrates).
- **Take Care Of:** Add new feature Zod schemas and regex/numeric rules to `ConstantsValidation.ts` (never inline regexes inside screens/hooks), and remove `vehicles` from `app.store.ts` once Module 4C (`ExploreScreen`, `SpotDetailsScreen`) switches to `useVehiclesQuery()`.

## 2026-12-25 — Module 4B Dev Mock Handler, Auth/Role Routing & Audit Fixes
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Added `__DEV__`-only `mobile/src/services/__mocks__/devMockHandler.ts` (`installDevMockHandler`, `resetDevMockState`) supporting `GET`/`POST`/`PUT`/`DELETE` on `/api/v1/vehicles` backed by `INITIAL_VEHICLES`, lazy-registered inside `if (__DEV__)` in `mobile/src/app/_layout.tsx` (with unit tests in `mobile/src/services/__tests__/devMockHandler.test.ts`).
  - Updated `OtpScreen.tsx` to call `useAuthStore.getState().signIn(...)` on demo OTP verification, updated `mobile/src/app/index.tsx` to route unaccepted-terms sessions to `/onboarding/terms`, and kept `user.role` synced in `RoleSelectionScreen.tsx`.
  - Updated the inline Role Switcher in `ProfileScreen.tsx` to navigate via `router.replace(ROLE_LANDING_ROUTES[nextRole])` so switching roles swaps workspace tab groups immediately.
  - Restored readable dark-mode semantic tokens (`dangerButton`, `dangerText`, `dangerDark`, `dangerBg`, `successDark`, `successMuted`, `successBg`, `successBorder`) in `ConstantsTheme.ts` and `AppButton.tsx` (`tone="danger"`), removed unused `mobile/assets/images/qwqw.png`, and replaced remaining `ParkEZ` references in `SectionTitle.tsx` and `uiKit.test.tsx`.
- **Why:** Ensures Module 4B (`vehiclesService` + TanStack Query) works out-of-the-box in `__DEV__` without a running backend while staying tree-shakable in release builds, prevents auth/role state mismatches across onboarding and Profile role switching, and fixes invisible white-on-white destructive buttons in Dark Mode.
- **Take Care Of:** Keep `devMockHandler.ts` strictly required inside `if (__DEV__)` in `mobile/src/app/_layout.tsx` (Metro automatically strips it from production builds, so no manual removal is needed), and extend `devMockHandler.ts` as additional Module 4–5 screens migrate from `app.store.ts` to Module 2 services. **Before production (Module 4A):** replace the temporary `DEMO_OTP_CODE` (`'123456'`) + demo `signIn(...)` in `OtpScreen.tsx` with `authService.verifyPhoneOtp(...)`, and remove `app.store.ts`'s top-level `mockData.ts` import once all Module 4–5 screens migrate off `useAppStore`.

## 2026-12-23 — Module 3: Shared UI Kit, Root Providers & 3-Role Navigation Shell
- **Author / Teammate:** Suraj
- **Decision:**
  - Completed Module 3 shared UI kit in `mobile/src/components/`: `SectionTitle.tsx`, `GlassContainer.tsx` (lazy-loaded `expo-glass-effect` with safe surface fallback), `NoticeBanner.tsx` (bound to `useUiStore` with auto-dismiss), `QRCodeDisplay.tsx` (always high-contrast light frame + empty payload fallback), and `WorkspaceTabPlaceholder.tsx`, plus 10 unit tests in `mobile/src/components/__tests__/uiKit.test.tsx`.
  - Pinned `react-test-renderer@19.3.0` and added `react-native/react-private-interface` + `react-native/setup-env` to `jest.moduleNameMapper` in `mobile/package.json` so `@testing-library/react-native` component tests run cleanly under React Native 0.88 + `jest-expo` 58.
  - Updated `mobile/app.json` (`web.output: "single"`) and wrapped `mobile/src/app/_layout.tsx` in `GestureHandlerRootView`, `SafeAreaProvider`, `QueryClientProvider`, `BottomSheetModalProvider`, `ThemeProvider`, `GlobalNoticeOverlay`, startup `useAuthStore.getState().hydrate()`, and `subscribeAppLifecycle({ queryClient })`.
  - Replaced legacy `(tabs)/` with 3 role route groups (`(driver)/`, `(homeowner)/`, `(commercial)/`), added `onboarding/_layout.tsx`, `modals/role-switcher.tsx`, `ROLE_LANDING_ROUTES` in `ConstantsAppConfig.ts`, and smart auth/role redirection in `mobile/src/app/index.tsx`.
- **Why:** Unblocks parallel Priority 4–5 module development with distinct per-role URL segments (`home-dashboard`/`lot-dashboard`, `home-log`/`lot-log`, `home-profile`/`lot-profile`) so Expo Router never hits route collisions across transparent `(group)` folders while strictly keeping Commercial Lot free of in-app chat.
- **Take Care Of:** Always navigate to role landings via `ROLE_LANDING_ROUTES[role]` from `@/constants/ConstantsAppConfig` rather than hardcoding `/(tabs)/...`. Keep `mobile/src/app/` files as thin route wrappers pointing to `mobile/src/modules/`.

## 2026-12-23 — Multi-Role Account & Role-Switching Edge Cases
- **Author / Teammate:** Aditya Pachupate
- **Decision:** Keep the single-account, multi-role switching model (`SWITCHABLE_ROLES`: `driver`, `homeowner`, `commercial` via `useRoleStore`) where users register once by picking a starting role and switch/add roles anytime from Profile. Documented 5 required edge cases to enforce across `mobile/` (Modules 3–5) and the backend:
  1. **Self-booking block (backend):** A user must not be able to book their own home spot or commercial lot when switched into Driver mode.
  2. **Cross-role alerts & deep links:** If a Homeowner is in Driver mode when a driveway request arrives (or vice-versa for an active parking session), push notifications (`expo-notifications`) must still alert them with `{ targetRole, bookingId }` and automatically switch `activeRole` and deep-link to the target screen.
  3. **Active sessions stay safe:** Switching roles must only change the active mode/tabs—never clear active driver bookings or ongoing homeowner/lot sessions.
  4. **Role-specific rules still apply:** Ratings remain separated by target (`host` = star rating + tags only; `spot`/`driver`/`lot` = star rating + written review), and Commercial Lot mode still excludes in-app chat.
  5. **Commercial plan gate:** Switching from Driver/Homeowner to Commercial Lot Owner for the first time must prompt the `Pro Lot` subscription setup before activating their lot.
  - **Backend User Model (Recommended):** Instead of storing only a single `role: Role` field on the user profile, store both `activeRole: Role` (the mode the app opens in right now) and `roles: Role[]` (which roles the user has set up/unlocked, e.g., `['driver', 'homeowner']`). Keep onboarding single-select (pick your primary/starting role so signup stays fast and doesn't force users to fill both Vehicle and Driveway forms up front), and let them activate additional roles in 1 tap from Profile whenever needed.
- **Why:** Users frequently act as both Homeowner and Driver under one account, one phone/OTP, and one Gov ID verification. Capturing these edge cases early prevents self-booking fraud, missed 15-minute host requests, lost sessions, and plan-gate bypasses—while keeping signup conversion high.
- **Take Care Of:** When finalizing backend user DTOs (`AuthUserDTO`), migrate from single `role` to `activeRole` + `roles: Role[]` when ready. On the client, keep `RoleSelectionScreen` routing synced once Module 3 splits `(driver)`, `(homeowner)`, and `(commercial)` route groups. Consider adding a 1-tap role switch pill in Profile and a cross-role alert banner for pending host requests / active parks.

## 2026-12-23 — Mobile Profile Hub, Internal Sub-Pages & Live Theme Switching
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Built `mobile/src/modules/profile/` (`ProfileScreen.tsx`, `EditProfileScreen.tsx`, `MyRatingScreen.tsx`, `FavouritesScreen.tsx`, `PaymentsScreen.tsx`, `ReferralsScreen.tsx`, `HelpScreen.tsx`, `SettingsScreen.tsx`, `TermsReferenceScreen.tsx`, `components/ProfileMenuRow.tsx`, `profileHelpers.ts`, and Jest tests in `__tests__/profile.test.ts`).
  - Wired thin Expo Router wrappers in `mobile/src/app/(tabs)/profile.tsx` and `mobile/src/app/profile/{edit,rating,favourites,payments,referrals,help,settings,terms}.tsx` (with `/profile/terms` providing a read-only Community Terms & Cash Rules reference without re-prompting Accept & Continue).
  - Added persisted Light / Dark / System theme preference (`THEME_PREFERENCES`, `STORAGE_KEYS.THEME_PREFERENCE`) and granular notification toggles (`STORAGE_KEYS.NOTIFICATION_PREFS`) in `storage.service.ts` + `ui.store.ts`, built a reusable `components/AppSwitch.tsx` with high-contrast `switchTrackOff` / `switchTrackBorderOff` / `switchThumbOff` / `switchThumbOn` tokens in `ConstantsTheme.ts` (avoiding Android's translucent native `Switch` track), and updated `hooks/use-color-scheme.ts`, `hooks/use-color-scheme.web.ts`, and `app/_layout.tsx` (`StatusBar`) so selecting a theme in Settings switches the entire app live.
  - Added domain constants (`THEME_PREFERENCES`, `PAYMENT_METHOD_TYPES`, `CARD_BRANDS`, `REFERRAL_STATUS`, `PROFILE_DEFAULTS`) in `ConstantsDomain.ts`, types (`ThemePreference`, `PaymentMethod`, `UserProfileInfo`, `UserRatingItem`, `ReferralRecord`, `NotificationPreferences`, `HelpFaqItem`) in `TypesDomain.ts`, and centralized copy in `ConstantsMessages.ts` (`MESSAGES.profile`).
  - Kept the Role Switcher card inline on `ProfileScreen` for now (to be moved to its own page later), displayed the verified tick next to the profile name (with OAuth linking noted as upcoming), and preserved the Cash-at-Spot notice on `PaymentsScreen` and the Owner rating-only rule on `MyRatingScreen`.
- **Why:** Delivers the full Profile experience (personal info editing with photo picker, rating breakdown, bookings shortcut, favourites management, cards/UPI management, referrals, searchable help FAQs, and live theme/notification/account settings) while strictly following PullOver's `#AAF466` + `Manrope`/`DMSans` design tokens and single-source-of-truth rules.
- **Take Care Of:** Keep `mobile/src/app/(tabs)/profile.tsx` and `mobile/src/app/profile/*.tsx` as thin route wrappers. When backend `/users/me`, `/reviews`, and `/payments` endpoints are wired via TanStack Query, replace the temporary `profile`, `paymentMethods`, `userRatings`, and `referrals` state in `app.store.ts` (and keep `ui.store.ts` strictly for client UI preferences like `themePreference` and `notificationPrefs`). When moving the Role Switcher out of `ProfileScreen` to its own page, remove the bottom Role Switcher `Card` from `ProfileScreen.tsx`.

## 2026-12-22 — Module 2 Deferred Cleanup: `app.store.ts` Direct `__mocks__/mockData.ts` Import
- **Author / Teammate:** Aditya Pachupate
- **Decision:** Explicitly tracking the removal (or `__DEV__` gating) of `mobile/src/store/app.store.ts`'s direct import of `mobile/src/services/__mocks__/mockData.ts` as the **only remaining deferred cleanup item** for Module 2. Module 2 itself is otherwise functionally complete and does not block Module 3.
- **Why:** Existing prototype UI screens (`Explore`, `Bookings`, `Vehicles`) still read and mutate temporary entity arrays through `useAppStore`. Removing `mockData.ts` right now would break those screens before TanStack Query hooks and Module 2 services replace them.
- **Take Care Of:** Once Module 3 adds `QueryClientProvider` in `mobile/src/app/_layout.tsx` and **all** screens in Modules 4–5 migrate off `useAppStore` to TanStack Query + Module 2 services, remove `app.store.ts` (or gate `__mocks__/mockData.ts` strictly behind `__DEV__`) so mock fixtures are excluded from production builds. If running without a live backend in dev, wire mocks via `registerDevMockHandler` in `mobile/src/services/api/client.ts`.

## 2026-12-22 — Module 2 Domain Services Completion (Lots, Logs, Bookings, Chat, Disputes)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Completed Module 2 domain API services in `mobile/src/services/`: `lots.service.ts` (`updateLotSetup`, `updateLotQuota`, `recordGateEntry`, `recordGateExit`), `logs.service.ts` (`getLogs`, `exportLogsCsv`), `bookings.service.ts` (`getBookings`, `getBookingById`, `createBooking`, `acceptBooking`, `declineBooking`, `cancelBooking`, `checkInBooking`, `extendBooking`, `checkOutBooking`, `submitRating`), `chat.service.ts` (`getThreads`, `getMessages`, `sendMessage`), and `disputes.service.ts` (`createDispute`).
  - Added all corresponding request/response DTOs (`LogQueryParams`, `LogExportResponse`, `BookingQueryParams`, `CreateBookingInput`, `DeclineBookingInput`, `CancelBookingInput`, `CheckInBookingInput`, `ExtendBookingInput`, `CheckOutBookingResponse`, `ChatThreadDTO`, `ChatMessagesQueryParams`, `SendChatMessageInput`, `CreateDisputeInput`, `DisputeDTO`, `ParkingLogResponse`, `ChatMessagesResponse`) in `mobile/src/types/TypesApi.ts` with JSDoc comments.
  - Added Jest unit tests for every new service (`lots.service.test.ts`, `logs.service.test.ts`, `bookings.service.test.ts`, `chat.service.test.ts`, `disputes.service.test.ts`).
- **Why:** Completes the full Priority 2 data & service layer so Priority 4–5 UI modules can bind to typed service contracts (and TanStack Query hooks) without touching raw `fetch` or endpoint strings.
- **Take Care Of:** Keep all UI screens calling these services (never `apiClient` or `ENDPOINTS` directly), and preserve Commercial Lot chat exclusion (`chatService` is for Home Parking only). Note: `mobile/src/store/app.store.ts` still imports `mobile/src/services/__mocks__/mockData.ts` for temporary prototype UI state—once Module 4–5 screens switch to TanStack Query + Module 2 services, remove that import so `__mocks__/` is excluded from production builds.

## 2026-12-22 — Host Service Naming, Lot Input DTOs & JSDoc Comment Standard
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Moved `ENDPOINTS.SPOTS.HOST_PUBLIC` → `ENDPOINTS.HOST.PUBLIC` in `mobile/src/services/api/endpoints.ts` and standardized `hostService` methods in `mobile/src/services/host.service.ts` to `getHostPublicProfile`, `getHostDashboard`, `saveHostSpace`, and `toggleHostAvailability` (verified with `mobile/src/services/__tests__/host.service.test.ts` and updated `spots.service.test.ts`).
  - Added `HostDashboardDTO`, `SaveHostSpaceInput`, `UpdateLotSetupInput`, `UpdateLotQuotaInput`, `GateScanInput`, and `GateScanResponse` to `mobile/src/types/TypesApi.ts` with JSDoc comments explaining each type and why server-owned (`id`, `updatedAt`) and live occupancy (`carOccupiedBays`, `bikeOccupiedBays`) fields are omitted from setup payloads.
  - Added a Documentation & Comments rule to `AGENTS.md` requiring short, clear comments on everything we code (types/DTOs, constants, services, stores, middlewares, hooks, utils, and components) so developers immediately understand what each piece does and why.
- **Why:** Keeps endpoint/method naming consistent (`Host` prefix), prevents setup forms from overwriting live bay occupancy or server-managed fields, and ensures future developers and AI agents immediately understand type boundaries from inline JSDoc comments.
- **Take Care Of:** Always include short, clear comments on everything we code (and document omitted/constrained fields in `TypesApi.ts`) so teammates and AI agents can understand the intent immediately.

## 2026-12-22 — Expo Go Safe Lazy-Load for MMKV (`NitroModules`)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Added `react-native-nitro-modules` (required peer dependency for `react-native-mmkv` v4) in `mobile/package.json`.
  - Updated `mobile/src/services/storage.service.ts` to replace the top-level `react-native-mmkv` value import with `import type { MMKV }`, and to lazy-require `expo-constants` (`isExpoGoRuntime()`) and `react-native-mmkv` inside `getKv()`, falling back to the in-memory adapter on Web and Expo Go (`ExecutionEnvironment.StoreClient`).
- **Why:** A static top-level import of `react-native-mmkv` evaluates `react-native-nitro-modules` at bundle load time, crashing Expo Go on boot with `Failed to get NitroModules`. Lazy-requiring inside `getKv()` preserves MMKV in native dev/EAS builds while keeping Expo Go and Jest working without native NitroModules bindings.
- **Take Care Of:** Keep `react-native-mmkv` as `import type` only at the top of `storage.service.ts` (never a static value import). When installing packages with `npm`, always pass `--no-package-lock` so `bun.lock` stays the sole lockfile.

## 2026-12-22 — Mobile Bookings Screen (3-Tab Layout) & Live Booking Details Timer
- **Author / Teammate:** Sudhanshu Uttarwar
- **Decision:**
  - Built `mobile/src/modules/booking/` (`BookingsScreen.tsx`, `BookingDetailsScreen.tsx`, `BookingCard.tsx`, `useBookingTimer.ts`, and unit tests in `bookingTimer.test.ts`) and wired thin Expo Router wrappers in `mobile/src/app/(tabs)/bookings.tsx` and `mobile/src/app/booking/[id].tsx`.
  - Fixed `mobile/src/components/FloatingTabBar.tsx` for Expo Router v58 (`BottomTabBarProps` passes `emitter` and `navigateToTab(route.key)` instead of `navigation`), added `zIndex: 100`, and updated hidden-tab filtering (`options.hidden` / `tabBarItemStyle.display === 'none'`) so all bottom tabs (`Explore`, `Bookings`, `Vehicles`, `Profile`) navigate cleanly.
  - Split the Bookings screen into **3 tabs** (`Active`, `Completed`, `Cancelled`) via `BOOKING_TABS` and status grouping constants (`ACTIVE_BOOKING_STATUSES`, `COMPLETED_BOOKING_STATUSES`, `CANCELLED_BOOKING_STATUSES`, `BOOKING_TIMER_DEFAULTS`) in `ConstantsDomain.ts`, with all copy centralized in `ConstantsMessages.ts`.
  - Added a live ticking **Time Remaining** countdown (`HH:MM:SS`) with progress bar, 15-min pre-expiry warning, overstay calculation, and `AppState` foreground resync (`useBookingTimer.ts`), driven by server-authoritative ISO timestamps (`checkedInAt`, `graceEndsAt`, `requestExpiresAt`) when available.
  - Added interactive mock booking actions (`checkInBooking`, `extendBooking`, `completeBooking`, `cancelBooking`) to `app.store.ts`, enriched `INITIAL_BOOKINGS` in `services/__mocks__/mockData.ts` across all 3 tabs, and added a `'danger'` tone to `components/Pill.tsx`.
  - Strictly preserved the `#AAF466` + `Manrope`/`DMSans` theme (`ConstantsTheme.ts`) and enforced Commercial Lot chat restriction (no in-app chat button on commercial bookings).
- **Why:** Gives drivers clear separation between ongoing/upcoming bookings, completed history, and cancelled stays while providing an immediate, background-resilient countdown view on tap without breaking existing Module 1–2 contracts.
- **Take Care Of:** Keep `calculateCashTotal()` labeled as a cash settlement preview/estimate until backend check-out ledger APIs (`bookings.service.ts` + TanStack Query) replace the temporary `app.store.ts` booking mutations. Keep `mobile/src/app/(tabs)/bookings.tsx` and `mobile/src/app/booking/[id].tsx` as thin route wrappers.

## 2026-12-21 — Rating & Review Product Rule (Owner Rating-Only vs. Spot/Driver/Lot Reviews)
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Added `RATING_DIRECTIONS.SPOT` (`'spot'`) and `REVIEW_SORT_OPTIONS` (`recent`, `highest`, `lowest`) to `mobile/src/constants/ConstantsDomain.ts` and `ReviewSortOption` to `mobile/src/types/TypesDomain.ts`.
  - Updated `ReviewDTO` (`targetType`, optional `comment?`), `ReviewQueryParams` (`driverId?`, `targetType?`, `sort?: ReviewSortOption`), and added discriminated `SubmitRatingInput` in `mobile/src/types/TypesApi.ts`: **Owner (`host`) receives star rating + tags only (no `comment`), while Parking Spot (`spot`), Driver (`driver`), and Commercial Lot (`lot`) support both star rating and written review (`comment`)**.
  - Updated `docs/MIGRATION_PLAN.md`, moved `getHostPublicProfile` → `hostService.getPublicProfile` in `mobile/src/services/host.service.ts`, renamed `getReviews` → `getSpotReviews` in `mobile/src/services/spots.service.ts`, and expanded `spots.service.test.ts`.
- **Why:** Enforces the exact business rule at compile time so the Rating screen (Module 5A) and Profile/Public Profile screens (Module 4C/4F) never send or render written reviews on Owner (`host`) targets.
- **Take Care Of:** Always pass `targetType` from `RATING_DIRECTIONS` when fetching or submitting ratings/reviews, and hide the comment box when `targetType === RATING_DIRECTIONS.HOST`.

## 2026-12-21 — Industry-Standard Service Namespace Split & `vehicles.service.ts` / `spots.service.ts`
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Split spot-related services 1:1 by backend resource/role namespace instead of combining all roles into `spots.service.ts`: `spots.service.ts` (Driver discovery & spot/lot reviews via `getSpotReviews`), `host.service.ts` (Homeowner `/api/v1/host/*`), `lots.service.ts` (Commercial `/api/v1/lots/*`), and `logs.service.ts` (shared `/api/v1/logs/*`).
  - Completed `mobile/src/services/vehicles.service.ts` (`getVehicles`, `createVehicle`, `updateVehicle`, `deleteVehicle`) + `vehicles.service.test.ts`, and `mobile/src/services/spots.service.ts` (`getSpots`, `getSpotById`, `getSpotReviews`) + `spots.service.test.ts`.
- **Why:** Prevents merge conflicts across teammates working in parallel on Explore (4C), Homeowner (4D), and Commercial (4E), mirrors `endpoints.ts` 1:1, and keeps each service single-responsibility.
- **Take Care Of:** Keep public read endpoints in `spots.service.ts`, Homeowner operations/public profile in `host.service.ts`, Commercial quota/gate endpoints in `lots.service.ts`, and shared log queries/exports in `logs.service.ts`.

## 2026-12-20 — Prefix All Type Filenames with `Types`
- **Author / Teammate:** Aditya Pachupate
- **Decision:** Renamed `mobile/src/types/api.ts` → `TypesApi.ts` and `mobile/src/types/domain.ts` → `TypesDomain.ts`, updating all `@/types/*` imports, `AGENTS.md`, and `docs/MIGRATION_PLAN.md`.
- **Why:** Matches the `Constants*` prefixing convention (`ConstantsApi.ts`, `ConstantsDomain.ts`, etc.) so type files are immediately identifiable by filename.
- **Take Care Of:** Always name any new file inside `mobile/src/types/` with the `Types` prefix (`Types<Topic>.ts`), and close any old `api.ts` / `domain.ts` tabs so VS Code does not auto-save stale buffers.

## 2026-12-20 — Prefix All Constants Filenames with `Constants`
- **Author / Teammate:** Aditya Pachupate
- **Decision:** Prefixed all files in `mobile/src/constants/` with `Constants`: `ConstantsApi.ts`, `ConstantsAppConfig.ts`, `ConstantsDomain.ts`, `ConstantsMessages.ts`, `ConstantsStorageKeys.ts`, `ConstantsTheme.ts`, and updated all imports and docs across the repo.
- **Why:** Makes constants files immediately distinguishable by filename across editor tabs and imports (`@/constants/ConstantsDomain`, `@/constants/ConstantsMessages`, etc.).
- **Take Care Of:** Always name any new file inside `mobile/src/constants/` with the `Constants` prefix (`Constants<Topic>.ts`), and close any stale `usePulloverStore.ts` editor buffer so it is not auto-saved back onto disk.

## 2026-12-20 — Module 2 Step 4: API Endpoints & HTTP Client
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Created `mobile/src/services/api/endpoints.ts` centralizing all `/api/v1/*` paths and `mobile/src/services/api/client.ts` (`apiClient.get/post/put/patch/delete/request`) with tracing headers (`X-Request-ID`, `X-App-Version`, `X-Platform`), auto `Idempotency-Key` on mutations, 15s timeout via `AbortController`, `401` single-flight refresh retry, `AppApiError` normalization, and `__DEV__`-only `registerDevMockHandler`.
  - Added `mobile/src/constants/api.ts` (`API_CONFIG`, `API_PATH_SEGMENTS`), `HTTP_METHODS`, `HTTP_STATUS`, and `API_HEADERS` constants in `mobile/src/constants/domain.ts` so `client.ts` and `endpoints.ts` contain zero inline route/config literals, plus unit tests in `mobile/src/services/api/__tests__/client.test.ts` (3 tests passing).
- **Why:** Ensures every screen/domain service shares consistent tracing, basement-garage idempotency, token refresh retry, and structured error handling while keeping `__DEV__` mocks tree-shakable in release builds.
- **Take Care Of:** Always pass `EXPO_PUBLIC_API_URL` via env config in staging/prod; never import `__mocks__/mockData.ts` unconditionally in production services without `if (__DEV__)` gating.

## 2026-12-20 — Module 2 Step 3: Auth, Error & AppState Middlewares
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Implemented `mobile/src/middlewares/auth.interceptor.ts` (`attachAuthHeader` + single-flight `refreshAccessTokenWithMutex`), `error.interceptor.ts` (`AppApiError`, `normalizeApiError` using `resolveApiErrorMessage()`, `registerErrorReporter` Sentry hook), and `appState.middleware.ts` (`syncServerClockOffset` + `subscribeAppLifecycle` integrating `AppState`, TanStack Query `focusManager`/`onlineManager`, and `queryClient.invalidateQueries()`).
  - Added `HTTP_STATUS`, `AUTH_HEADER_PREFIX`, `UNKNOWN_REQUEST_ID`, and `API_ERROR_CODES.UNKNOWN_ERROR` to `mobile/src/constants/domain.ts`.
  - Added unit tests in `mobile/src/middlewares/__tests__/middlewares.test.ts` (4 tests covering Bearer injection, 401 refresh mutex + signOut fallback, `ApiError` normalization + 5xx reporting, and foreground/reconnect clock sync + cache invalidation).
- **Why:** Keeps token refresh race-free, prevents leaking raw backend/PII details in UI/logs, and keeps countdown timers & query caches synced after backgrounding or basement-garage signal loss without hard-coupling to NetInfo/Sentry SDKs before they are installed.
- **Take Care Of:** Pass a `registerConnectivityListener` (NetInfo) and `registerErrorReporter` (Sentry) adapter when wiring root `_layout.tsx` in Module 3; never log tokens, Gov IDs, or PINs inside `error.interceptor.ts`.

## 2026-12-20 — Code Review Fixes: Store Consolidation, Storage Security, Theme Tokens & ESLint
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Removed client state duplication from `mobile/src/store/app.store.ts` (`role`, `selectedVehicleId`, `filters`, `termsAccepted`) and wired all PR #4 screens (`RoleSelectionScreen`, `TermsScreen`, `ExploreScreen`, `SpotDetailsScreen`, `VehiclesListScreen`, `VehicleFormScreen`, `(tabs)/profile`) to `useRoleStore`, `useExploreFilterStore`, and `useAuthStore`. `app.store.ts` now holds only temporary mock entity arrays until Module 2 services + TanStack Query replace them.
  - Removed `pin` from `OfflineTicketCache` in `storage.service.ts` (PINs live strictly in encrypted `SecureStore`); persisted `AUTH_USER` & `TERMS_ACCEPTED` in `STORAGE_KEYS` so `auth.store.ts` `hydrate()` restores `user` and `termsAccepted` on cold launch when an access token is present.
  - Added semantic UI color tokens (`onPrimary`, `onDark`, `onDarkMuted`, `darkCard`, `chipActiveBg`, `chipActiveText`, `danger*`, `success*`, `warning*`, `info*`, `star`, `googleBlue`, `shadow`) to `mobile/src/constants/theme.ts` and replaced all hardcoded hex colors across `components/` and `modules/`.
  - Added `mobile/eslint.config.js` (`eslint-config-expo/flat`) and moved `PhoneScreen` copy to `MESSAGES.onboarding`.
- **Why:** Fixes dark-mode inconsistencies, keeps sensitive PINs in encrypted storage, ensures persisted role/filter/auth state survives app restarts, and establishes clean `eslint` verification.
- **Take Care Of:** Keep `app.store.ts` limited to temporary mock entity collections until Module 2 Steps 4–5 + Module 4 TanStack Query hooks replace it; run `npx eslint .` if `bun` is not installed (since `npx expo lint` tries to spawn `bun` when `bun.lock` exists).

## 2026-12-20 — Dedicated Domain & Storage Constants (Zero Hardcoded Literals) & Module 2 Steps 1–2
- **Author / Teammate:** Aditya Pachupate
- **Decision:**
  - Created `mobile/src/constants/domain.ts` (roles `CONST_ROLE_*` / `ROLES`, `DEFAULT_ROLE`, `VEHICLE_TYPES`, `PARKING_TYPES`, `SPOT_AVAILABILITY`, `SPOT_IMAGE_KEYS`, `PRICING_DURATIONS`, `CONST_SETTLEMENT_CASH`, `BOOKING_STATUS`, `RECORD_STATES`, `CHAT_SENDERS`, `RATING_DIRECTIONS`, `NOTICE_TONES`, `FILTER_DEFAULTS`, `API_ERROR_CODES`) and `mobile/src/constants/storageKeys.ts` (`STORAGE_KEYS`, `SECURE_KEYS`).
  - Updated `mobile/src/types/domain.ts` to derive its union types directly from `src/constants/domain.ts`.
  - Expanded `mobile/src/constants/messages.ts` (`CONST_WELCOME_MSG`, `onboarding`, `vehicleFit`, `vehicles`, `explore`, `bookings`) and `mobile/src/constants/appConfig.ts` (`SWITCHABLE_ROLES`, `AMENITY_KEYS`, `ONBOARDING_TERMS`, `COMMERCIAL_PRO_PLAN`), and refactored `utils/`, `services/`, `store/`, `app/(tabs)/`, and `modules/` to eliminate hardcoded role/type/status/message strings.
  - Renamed files to avoid the `pullover`/`parkex` brand word in filenames: `constants/pullover.ts` → `constants/appConfig.ts`, `store/usePulloverStore.ts` → `store/app.store.ts` (`useAppStore`), `utils/__tests__/pulloverModel.test.ts` → `utils/__tests__/domainLogic.test.ts`.
  - Added Module 2 Step 1 (`storage.service.ts` with MMKV v4 + SecureStore + Web/Jest fallbacks) and Step 2 (client Zustand stores `auth.store.ts`, `role.store.ts`, `exploreFilter.store.ts`, `ui.store.ts` + unit tests).
  - Note: PR #4 also introduced `mobile/src/store/app.store.ts` alongside the modular `auth`/`role`/`exploreFilter`/`ui` stores; both now share `DEFAULT_ROLE` and `FILTER_DEFAULTS` from `@/constants/domain`.
- **Why:** Eliminates magic string literals (`'driver'`, `'car'`, `'All areas'`, `'Hour'`, `'Cash at spot'`, error strings) across stores, utils, services, and UI screens, keeps TypeScript types locked to exact constant values, and keeps filenames clean and domain-focused without app branding.
- **Take Care Of:** Never write raw role/type/status literals or inline user/error copy in code—always add/import them from `mobile/src/constants/domain.ts`, `storageKeys.ts`, `appConfig.ts`, or `messages.ts`, and do not include `pullover`/`parkex` in mobile filenames. `isHydrated` in `auth.store.ts` tracks whether `SecureStore` token check finished on launch before routing away from splash.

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
  - Configured `jest-expo` + `@react-native/jest-preset` and `"types": ["jest"]` in `mobile/tsconfig.json`; ported all tests to `mobile/src/utils/__tests__/pulloverModel.test.ts` (8/8 passing).
- **Why:** Explicit naming prevents confusing bay counts with prices; optional extended rates let owners offer hourly-only parking while `getSpotRate()` falls back to MVP multipliers; centralized `resolveApiErrorMessage()` handles offline + dynamic server `Retry-After` errors consistently.
- **Take Care Of:** Do not re-add `CHECK_IN_PIN` or mock arrays to `constants/`; keep mocks strictly in `services/__mocks__/mockData.ts` (Module 2). Keep `calculateCashTotal()` as preview-only (backend owns the final settlement ledger).
