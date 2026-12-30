# PullOver — Module-by-Module React Native Migration Plan

> **Purpose:** This document is a step-by-step engineering blueprint to migrate the PullOver web prototype (`frontend/`) into a scalable, production-ready React Native (Expo) application (`mobile/`).
>
> **Core Principle:** Treat `frontend/` strictly as an **MVP product reference—not the final UI or architecture**. Our goal in `mobile/` is a **production-grade iOS & Android app**. Every module, library, and folder below includes **What it does**, **Why we use it**, and **Where it fits in the whole app**—so every developer on the team understands the architecture and can build **one module at a time** without guesswork.

---

## 1. Current State of `mobile/` (What Already Exists)

Before writing any code, here is what is currently in `mobile/` after inspecting `mobile/package.json`, `mobile/assets/`, and `mobile/src/`:

1. **Dependencies Already Installed (`mobile/package.json`):**
   - **Core & Navigation:** `expo` (`~58.1.4`), `react-native` (`0.88.2`), `expo-router` (`~58.1.1`), `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`.
   - **State, Forms & Data:** `zustand` (`^5.1.0`), `@tanstack/react-query` (`^5.108.7`), `react-hook-form` (`^7.93.0`), `@hookform/resolvers`, `zod` (`^4.6.7`), `date-fns` (`^4.4.0`).
   - **Storage:** `react-native-mmkv` (`^4.3.2`) + `react-native-nitro-modules` (lazy-required for Expo Go safety), `expo-secure-store` (`~58.0.4`).
   - **Native Capabilities:** `react-native-maps` (`1.29.11`), `expo-location`, `expo-camera`, `expo-image-picker`, `expo-notifications`, `expo-linking`, `react-native-qrcode-svg`, `expo-glass-effect`, `expo-image`, `expo-constants`.
   - **UI, Typography & Icons:** `@expo-google-fonts/manrope`, `@expo-google-fonts/dm-sans`, `@expo-google-fonts/inter`, `@expo/ui`, `lucide-react-native`, `@expo/vector-icons`, `react-native-svg`, `@gorhom/bottom-sheet`.
   - **Testing:** `jest`, `jest-expo`, `@testing-library/react-native`.
   - **Not Yet Installed (Install with `npx expo install` when implementing):** `@shopify/flash-list` (`FlashList`), `@sentry/react-native`, `@react-native-community/netinfo`, `expo-haptics`, `expo-updates`, and Google Sign-In OAuth SDK.
2. **Assets Already Staged (`mobile/assets/`):**
   - `images/img.png`, `images/welcome-sedan.png`, and `images/spots/` (`covered-carport.png`, `greenwood-driveway.png`, `metro-commercial-deck.png`, `welcome-sedan.png`).
3. **Current `mobile/src/` Architecture Status:**
   - **Completed Foundations (Modules 1, 2, 3, and 4B):**
     - `src/types/` (`TypesDomain.ts`, `TypesApi.ts`) and `src/constants/` (`ConstantsDomain.ts`, `ConstantsStorageKeys.ts`, `ConstantsApi.ts`, `ConstantsAppConfig.ts`, `ConstantsMessages.ts`, `ConstantsTheme.ts`, `ConstantsValidation.ts`).
     - `src/utils/` (pure fit, pricing, filters, and formatters + Jest suite) and `src/services/` + `src/middlewares/` + `src/store/` (plus `__DEV__`-only `services/__mocks__/devMockHandler.ts` handling vehicles, `APP_CONFIG`, and onboarding/logout auth endpoints).
     - `src/components/` shared UI kit (`AppButton`, `AppErrorBoundary`, `AppSwitch`, `Card`, `FloatingTabBar`, `GlassContainer`, `NoticeBanner`, `Pill`, `QRCodeDisplay`, `ScreenHeader`, `SectionTitle`, `WorkspaceTabPlaceholder`) and 3-role Expo Router shell (`src/app/_layout.tsx`, `src/app/index.tsx`, `(driver)/`, `(homeowner)/`, `(commercial)/`, `onboarding/`, `modals/role-switcher.tsx`).
     - `src/modules/vehicles/` (Module 4B) migrated onto TanStack Query + `react-hook-form` + `zod`.
   - **In Progress (Modules 4A, 4F, 5A):**
     - **4A (`modules/auth/`):** 9 onboarding screens (including `CommercialLogin`, `CommercialTerms`, and optional `ProfileSetupScreen` `A7`) wired to `authService`; Google/Apple OAuth SDKs and live backend billing/profile wiring remain.
     - **4C (`modules/explore/`):** **Complete (Expo Go / Dev Mock Ready)** — `ExploreScreen`, `SpotDetailsScreen`, `SpotCard`, opaque `FilterBottomSheet` (`B2`), interactive `ExploreMapView` preview, and `PublicProfileScreen` (`B11`/`C6`/`D5`, `/host/[id]`) migrated to TanStack Query + `spotsService`/`hostService`/`vehiclesService` with Quick-Add Vehicle prompt and strict **no-phone-number privacy policy** *(native `MapView` API key setup and `/booking/summary` handoff deferred until dev build / Module 5A)*.
     - **4F (`modules/profile/`):** 10 Profile/Settings/RoleSwitcher screens exist on `useAppStore`; TanStack Query migration, Bio + Cancellation Reliability badge, sortable Taken/Given reviews (`E4`), `VerifyIdScreen` (`E1`), multi-role switching edge cases, and aligning `PaymentsScreen` strictly to Cash-at-Spot + Commercial subscription billing (`D6`) are pending.
     - **5A (`modules/booking/`):** `BookingsScreen` (upgraded 3-tab `Active`/`Completed`/`Cancelled` layout) and `BookingDetailsScreen` (`useBookingTimer`) exist on `useAppStore`; `BookingSummaryScreen` (`B6`), `PendingRequestScreen` (`B7`), `ActiveSessionScreen` (`B8`/`C4`), `ReceiptScreen` (`B10`), `RatingScreen` (`E5`), `BookingCancellationModal` (`E6`), and Query migration are pending.
   - **Pending (Modules 4D, 4E, 5B, 5C):** Homeowner, Commercial, Home Chat, and 24h Disputes/Support Tickets screens (tabs currently use `WorkspaceTabPlaceholder`).

---

## 2. The Big Picture: How PullOver Works

PullOver is a **3-role neighborhood parking marketplace** with **cash-only settlement** (`Cash at spot`):

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                         PULLOVER MOBILE APP                               │
│                                                                         │
│  ┌──────────────┐   ┌──────────────────┐   ┌─────────────────────────┐  │
│  │ Driver/Rider │   │    Homeowner     │   │  Commercial Lot Owner   │  │
│  │              │   │  (Free Hosting)  │   │  (Subscription + Quota) │  │
│  ├──────────────┤   ├──────────────────┤   ├─────────────────────────┤  │
│  │ • Explore    │   │ • Dashboard      │   │ • Lot Dashboard         │  │
│  │ • Bookings   │   │ • Space/Pricing  │   │ • Lot Setup & Quota     │  │
│  │ • Vehicles   │   │ • Parking Log    │   │ • Parking Log           │  │
│  │ • Chat/Prof. │   │ • Chat/Profile   │   │ • Profile & Settings    │  │
│  └──────┬───────┘   └────────┬─────────┘   └────────────┬────────────┘  │
│         │                    │                          │               │
│         └────────────────────┼──────────────────────────┘               │
│                              ▼                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ Shared Core: Auth/OTP · Vehicle Fit Engine · Cash Pricing Engine  │  │
│  │              QR/PIN Check-In · 24h Disputes · Gov ID Verification │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Key Architectural & Design Rules from `frontend/` & PullOver Specs
- **Source of truth for business logic:** `frontend/src/lib/pullover-model.ts` (vehicle fit check, cash total + overstay calculation, spot filtering, 4-tab-per-role rules).
- **100% Cash-Only Spot Settlement (No Card/UPI Spot Checkout):** Drivers never enter card or UPI payment details to book or settle spots (`frontend/README.md`, `BRAINSTORMING.md`). Every booking uses **Locked Agreed Cash Price** + automatic post-buffer overstay calculation; client `PaymentsScreen` forms for adding personal cards/UPI must be aligned to Cash-at-Spot + Commercial subscription billing (`D6`) before production.
- **Commercial Lots have NO chat:** Only Home Parking supports in-app chat (`chat` / `chat-thread`) with the persistent anti-dispute safety banner. Commercial lots use Instant Book + Gate QR/PIN + upfront phone call only.
- **Upfront Owner/Lot Phone & Call CTA:** Both Homeowner and Commercial Lot phone numbers and `tel:` Call actions must be visible **before booking** on Explore `SpotCard`, `SpotDetails`, `BookingSummary`, and `PublicProfile`.
- **Two-Way vs. One-Way Ratings Rule:** Home Parking supports two-way ratings (**Owner (`host`) = star rating + tags only; `spot`, `driver`, `lot` = star rating + written review**). Commercial Lots receive **one-way user facility reviews only** (`driver` never rated by lot operators). Profiles display **Ratings Taken vs. Ratings Given** sortable by newest/highest/lowest.
- **Visual Direction & Surface Rules (`frontend/styles.css` → `ConstantsTheme.ts`):**
  - `mobile/` evolved the web MVP's *Metro Cobalt* tokens (`cobalt`, `marine`, `alabaster`, `sage`, `terra`) into the **Lime (`#AAF466`) + Deep Ink (`#040404`) + `Manrope`/`DMSans`** visual identity while retaining semantic status/map tokens in `ConstantsTheme.ts`.
  - **Opaque Filter Sheet Rule:** `FilterBottomSheet` (`B2`) must use a **solid opaque surface** (`theme.background`/`theme.surface` — never translucent blur), while floating tab bars (`FloatingTabBar`), bottom docks, and overlay modals use `GlassContainer` (`expo-glass-effect` / fallback).
  - Use `TabularNums` for all prices, countdowns, and quotas, `>= 44×44pt` touch targets, and respect system reduced-motion settings.
- **Screen Parity & Scope:** `frontend/src/features/pullover/PullOverApp.tsx` (1,997 lines) implements **27 interactive `Screen` views** (across 3 roles) **+ 3 overlays** (`FilterSheet`, `RoleMenu`, `ReportModal`). `USER_FLOWS_AND_SCREENS.md` defines **40 planned screens** (`A1–A7`, `B1–B11`, `C1–C7`, `D1–D6`, `E1–E9`), and `mobile/` has also introduced 9 Profile hub sub-screens (`EditProfile`, `MyRating`, `Favourites`, `Payments` [to cash/subscription-align], `Referrals`, `Help`, `Settings`, `TermsReference`, `RoleSwitcher`). Keep `frontend/` untouched as product reference while completing production modules inside `mobile/`.

### Data Sources: Where Every Piece of Data Comes From

| Domain / Feature | Primary Source | External Web Service / SDK | Local Device / Cache |
| :--- | :--- | :--- | :--- |
| **Auth & Phone OTP** | PullOver Backend (`/api/v1/auth/*`) | Google Sign-In OAuth SDK + SMS OTP Gateway (via Backend) | `expo-secure-store` (JWT access/refresh tokens) |
| **Spots & Map Discovery** | PullOver Backend (`/api/v1/spots`, PostGIS geo-search) | Google Maps / Apple Maps SDK (`react-native-maps`), `expo-location` (GPS) | TanStack Query in-memory cache |
| **User Vehicles** | PullOver Backend (`/api/v1/vehicles`) | — | TanStack Query + `MMKV` (`selectedVehicleId`) |
| **Bookings & Live Timers** | PullOver Backend (`/api/v1/bookings`) + WebSocket (`booking.*`) | `expo-notifications` (FCM/APNs push alerts) | `MMKV` (offline QR/PIN ticket cache) + `serverClockOffset` |
| **Check-In / Gate QR** | PullOver Backend (`/api/v1/bookings/:id/check-in`, `/lots/:id/gate`) | `expo-camera` (QR scanner) | `react-native-qrcode-svg` (local QR rendering) |
| **Homeowner & Lot Ops** | PullOver Backend (`/api/v1/host/*`, `/api/v1/lots/*`) + WebSocket | `expo-image-picker` (space photos) → Object Storage (S3/GCS) | `MMKV` (active role & UI preferences) |
| **Home Parking Chat** | PullOver Backend (`/api/v1/chat/*`) + WebSocket (`chat.message`) | `expo-notifications` (new message push) + Apple/Google Maps (`Linking`) | TanStack Query cache |
| **Gov ID & Disputes** | PullOver Backend (`/api/v1/verifications`, `/api/v1/disputes`) | Pre-signed S3/GCS Object Storage (`PUT` upload) + `expo-camera`/`image-picker` | **Never cached on disk** (Gov ID PII) |
| **Calls & External Maps** | — | Native Phone Dialer (`tel:`), Apple Maps / Google Maps (`Linking`) | Device OS |

---

## 3. Target Folder Architecture (`mobile/src/`)

Each folder has a single clear responsibility so multiple developers can work in parallel without merge conflicts:

```text
mobile/src/
├── app/                # Expo Router routes ONLY (thin 5-15 line wrappers)
├── modules/            # Feature slices (each team member can own a module)
│   ├── auth/           # Onboarding, Google/Phone OTP, Terms, Role select, Sub
│   ├── explore/        # Map + List, SpotCard, Filter bottom sheet
│   ├── vehicles/       # My Vehicles, Add/Edit Vehicle, Fit check badge
│   ├── booking/        # Summary, Pending 15m tracker, Active Session, Receipt, Rating
│   ├── homeowner/      # Host Dashboard, Requests queue, Space & Pricing setup
│   ├── commercial/     # Lot Dashboard, Quota setup, Gate QR & manual entry/exit
│   ├── chat/           # Chat Inbox & Thread (Home Parking only)
│   ├── profile/        # Self/Public Profile, Gov ID Verification, Role Switcher
│   └── disputes/       # 24h Report Issue modal & evidence upload
├── components/         # Shared UI design-system primitives (AppButton, Card, Pill, etc.)
├── constants/          # SINGLE Constants & Messages Library (ConstantsDomain.ts, ConstantsStorageKeys.ts, ConstantsApi.ts, ConstantsTheme.ts, ConstantsAppConfig.ts, ConstantsMessages.ts, ConstantsValidation.ts)
├── hooks/              # Reusable hooks (timers, app-state sync, location permissions)
├── middlewares/        # Request/response interceptors & app lifecycle sync
├── services/           # API client + domain services (mock-first, backend-ready)
├── store/              # Zustand client state stores (one small store per domain)
├── types/              # Shared TypeScript domain & API DTO types
└── utils/              # Pure business logic & formatters (migrated from pullover-model.ts)
```

### Standard Feature Folder Layout (`src/modules/<feature>/`)

Every feature module **must** follow this minimal, uniform structure—do **not** create unnecessary files or per-feature copies of shared layers:

```text
src/modules/<feature>/
├── screens/            # Screen components (e.g., ExploreScreen.tsx)
├── components/         # Feature-only UI subcomponents (e.g., SpotCard.tsx) — only if not reusable app-wide
└── hooks/              # Feature-only React Query / form hooks
```

---

## 4. Why Each Layer & Library Exists (Context & Rationale)

| Layer / Tool | What It Does | Why We Use It (Scaling & Collaboration) | Where It Fits in PullOver |
| :--- | :--- | :--- | :--- |
| **`utils/`** (`pullover-model` logic) | Pure TypeScript functions for vehicle fit, cash pricing, overstay, and spot filtering. | Zero React/RN dependencies—100% unit-testable with Jest and reusable across any screen. | Used by `explore`, `booking`, `vehicles`, `homeowner`, and `commercial`. |
| **`constants/`** (Constants & Messages Library) | Single centralized home for `ConstantsDomain.ts` (roles, vehicle/parking types, durations, statuses, error codes, filter defaults), `ConstantsStorageKeys.ts` (MMKV/SecureStore keys), `ConstantsApi.ts` (API base URL, timeouts, path segments), `ConstantsTheme.ts`, `ConstantsAppConfig.ts` (tabs, amenities, rules, onboarding terms), and `ConstantsMessages.ts` (`CONST_WELCOME_MSG`, `onboarding`, `explore`, `vehicles`, `vehicleFit`, `notFound`, `notExist`, `validation`, `network`, `booking` strings). | Prevents developers from creating duplicate constants or hardcoding raw role/type literals or conflicting error/not-found strings across screens, stores, and services. | Imported directly (`@/constants/ConstantsDomain`, `@/constants/ConstantsStorageKeys`, `@/constants/ConstantsApi`, `@/constants/ConstantsTheme`, `@/constants/ConstantsMessages`, `@/constants/ConstantsAppConfig`) to avoid barrel-file overhead. |
| **`components/`** (UI Kit) | `AppButton`, `Card`, `Pill`, `SectionTitle`, `GlassContainer`, `ScreenHeader`, `NoticeBanner`. | Gives the whole team identical building blocks matching the web design system, preventing UI drift. | Composed by every screen in `modules/`. |
| **`zustand`** (`store/`) | Lightweight client-side UI state split into small stores (`auth`, `role`, `exploreFilter`, `ui`). | Holds **client/UI state only** (never duplicates server data owned by TanStack Query), preventing stale state and merge conflicts. | Holds active role, selected vehicle ID, active filters, and UI notices. |
| **`@tanstack/react-query`** | Manages all server state: async fetching, caching, loading/error states, and cache invalidation. | Standardizes how every developer fetches spots, bookings, and logs. Eliminates manual `isLoading`/`error` boilerplate. | Wraps all `services/` calls in `modules/*/hooks/`. |
| **`services/`** (Adapter Pattern) | Typed functions (`spots.service.ts`, `bookings.service.ts`) with a `__DEV__`-only mock fallback. | Unblocks mobile development while backend APIs are built; `__DEV__` gating ensures mock data is tree-shaken out of production bundles. | Sits between `middlewares/` (HTTP client) and React Query hooks. |
| **`middlewares/`** | Auth token attachment, 401 refresh, error normalization (with Sentry), and `AppState` timer sync. | Keeps cross-cutting concerns out of feature code. `AppState` sync ensures 15m/20m/session countdowns stay accurate when the app is backgrounded. | Wraps `services/api/client.ts` and root `_layout.tsx`. |
| **`react-native-mmkv` & `expo-secure-store`** | Fast synchronous local storage (`MMKV`) + encrypted keychain/keystore (`SecureStore`). | `localStorage` does not exist in RN. `SecureStore` protects auth tokens/PINs; `MMKV` persists role & filters ~30x faster than AsyncStorage. | Wrapped behind `services/storage.service.ts`. |
| **`expo-router`** (`src/app/`) | File-based native navigation (Stack, Tabs, Modals, Deep Links). | Replaces `PullOverApp.tsx`'s manual `screenStack` array with real native transitions, Android hardware back button support, and deep linking. | Thin route files in `src/app/` render screens from `src/modules/`. |
| **`react-hook-form` + `zod`** | Schema-driven form state and validation. | Prevents scattered `useState` + manual regex checks across Vehicle, Space, Setup, and Phone/OTP forms. | Used in `auth`, `vehicles`, `homeowner`, `commercial`, `disputes`. |

---

## 5. Module-by-Module Implementation Roadmap (Kanban & Priority Architecture)

To let every team member pick up a module and code with **minimum interdependency**, modules are designed around two rules:
1. **Strict Folder Ownership & Zero Cross-Module Imports:** Each feature module owns its own folder (`src/modules/<name>/`) and its own thin route files (`src/app/<group>/<route>.tsx`). Peer feature modules **never import from each other**—they navigate via `expo-router` route paths/params and share state only through `src/types/`, `src/utils/`, `src/services/`, `src/store/`, and `src/components/`.
2. **Kanban Priority Ordering (`Priority 1` = Highest / Do First):** Upload each module below as a card in **`goodOldKanBan`** with its assigned **Priority**. Team members always pick the lowest available Priority number first (`1` → `2` → `3` → `4` → `5`). All modules sharing the same Priority number have **zero dependency on each other** and can be built **in parallel** by different developers.

### Kanban Upload & Dependency Matrix

| Module | Kanban Priority | Status | Depends On | Blocks | Owned Folder(s) | Parallelizable? |
| :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| **Module 1: Foundation (Types, Constants, Theme & Pure Logic)** | **1** | **Complete** | None | Module 2 | `src/types/`, `src/constants/`, `src/utils/` | Start first |
| **Module 2: Core Infrastructure (Storage, Services, Middlewares & Stores)** | **2** | **Complete** *(deferred `app.store.ts` cleanup)* | Priority 1 | Module 3 | `src/services/`, `src/middlewares/`, `src/store/` | Sequential after P1 |
| **Module 3: Shared UI Kit & Expo Router Navigation Shell** | **3** | **Complete** | Priority 1, 2 | All Priority 4+ | `src/components/`, `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/(driver\|homeowner\|commercial)/_layout.tsx`, `onboarding/_layout.tsx` | Sequential after P2 |
| **Module 4A: Auth & Onboarding** | **4** | **In Progress** *(6 screens on `authService`; OAuth + `A7` Bio/Photo pending)* | Priority 1–3 | None (routes into tabs) | `src/modules/auth/`, `src/app/onboarding/*` | Yes (with all P4) |
| **Module 4B: Driver Vehicles** | **4** | **Complete** *(supports `?returnTo` quick-add redirect for 4C/5A)* | Priority 1–3 | Optional enhance for 4C/5A | `src/modules/vehicles/`, `src/app/(driver)/vehicles.tsx`, `src/app/vehicle/form.tsx` | Yes (with all P4) |
| **Module 4C: Driver Explore & Spot Discovery** | **4** | **Complete** *(Query, opaque `B2` Filter sheet, `ExploreMapView` preview, Quick-Add Vehicle & `PublicProfileScreen` done; `/booking/summary` handoff waits for 5A)* | Priority 1–3 | 5A (entry point) | `src/modules/explore/`, `src/app/(driver)/explore.tsx`, `src/app/spot/[id].tsx`, `src/app/host/[id].tsx` | Yes (with all P4) |
| **Module 4D: Homeowner Operations** | **4** | **Complete** *(Dashboard, Incoming Requests 15m countdown, Space & Pricing with pre-signed uploads, Parking Log + CSV export)* | Priority 1–3 | 5A/5B (host session/chat) | `src/modules/homeowner/`, `src/app/(homeowner)/*` | Yes (with all P4) |
| **Module 4E: Commercial Lot Operations** | **4** | **Pending** | Priority 1–3 | None | `src/modules/commercial/`, `src/app/(commercial)/*` | Yes (with all P4) |
| **Module 4F: Profile & Gov ID Verification** | **4** | **In Progress** *(10 Profile sub-screens built; Query, Bio/Reliability, `Payments` cash-policy cleanup, `VerifyId` & multi-role gates pending)* | Priority 1–3 | None | `src/modules/profile/`, `src/app/profile/*`, `src/app/*/profile*`, `src/app/modals/role-switcher.tsx` | Yes (with all P4) |
| **Module 5A: Booking Lifecycle, Check-In, Receipt & Rating** | **5** | **In Progress** *(Bookings 3-tab + `useBookingTimer` built; Summary/Pending/Host+Driver Active Session/Receipt/Rating/Cancel modal & Query pending)* | Priority 1–3 (integrates with 4B/4C/4D routes) | 5B, 5C | `src/modules/booking/`, `src/app/(driver)/bookings.tsx`, `src/app/booking/[id].tsx` | Yes (with 5B/5C) |
| **Module 5B: Home Parking Chat** | **5** | **Pending** | Priority 1–3, 5A/4D route links | 5C (chat proof) | `src/modules/chat/`, `src/app/*/chat*` | Yes (with 5A/5C) |
| **Module 5C: 24h Disputes & Report Issue Modal** | **5** | **Pending** | Priority 1–3, 5A (Receipt) | None | `src/modules/disputes/`, `src/app/modals/report-issue.tsx` | Yes (with 5A/5B) |

---

### Module 1: Foundation — Common Types, Constants Library & Pure Business Logic
* **Kanban Priority:** `1` *(Pick up first)*
* **Depends On:** None
* **Blocks:** Module 2 (Priority 2)
* **Owned Folders:** `src/types/`, `src/constants/`, `src/utils/`
* **What it does:** Establishes the **single common place** for all shared TypeScript contracts, the **Constants & Messages Library**, design tokens, and pure PullOver domain rules.
* **Why we do this first:** Building all common files first guarantees every team member uses the exact same types, constants, and error/not-found messages—preventing duplicate `constants.ts` files or hardcoded strings across modules.
* **Where it fits:** The bedrock layer imported by every other module.
* **Files to create (in order):**
  1. **Common Types (`src/types/`):**
     - `src/types/TypesDomain.ts` — `Role`, `VehicleType`, `ParkingType`, `TabId`, `Vehicle`, `Booking`, `BookingStatus`, `ParkingRecord`, `ChatMessage`, `RatingTarget`.
     - `src/types/TypesApi.ts` — Split `PublicSpotDTO` (Explore/Details) from `HostSpaceDTO` & `CommercialLotDTO` (Owner/Lot config); define cursor-paginated `PaginatedResponse<T>` (`{ items, nextCursor }`) and standard `ApiError` (`{ code, message, requestId, details }`).
  2. **Constants & Messages Library (`src/constants/`):**
     - `src/constants/ConstantsDomain.ts` — All canonical domain string constants (`CONST_ROLE_*`, `ROLES`, `DEFAULT_ROLE`, `VEHICLE_TYPES`, `PARKING_TYPES`, `SPOT_AVAILABILITY`, `PRICING_DURATIONS`, `CONST_SETTLEMENT_CASH`, `BOOKING_STATUS`, `RECORD_STATES`, `CHAT_SENDERS`, `RATING_DIRECTIONS`, `NOTICE_TONES`, `FILTER_DEFAULTS`, `API_ERROR_CODES`, `HTTP_STATUS`, `HTTP_METHODS`, `API_HEADERS`) with zero runtime imports so `src/types/TypesDomain.ts` derives union types directly from them.
     - `src/constants/ConstantsStorageKeys.ts` — `STORAGE_KEYS` (MMKV) and `SECURE_KEYS` (Expo SecureStore).
     - `src/constants/ConstantsApi.ts` — `API_CONFIG` and `API_PATH_SEGMENTS` for API client & endpoints.
     - `src/constants/ConstantsTheme.ts` — Lime (`#AAF466`) + Deep Ink (`#040404`) mobile palette + semantic tokens adapted from `frontend/src/styles.css` (`cobalt`, `marine`, `alabaster`, `canvas`, `sage`, `terra`, `line`, `softBlue`, `mapGround`, `mapRoad`, `switch*`), `Manrope`/`DMSans` typography helpers, `TabularNums`, and `Radii.card` (`20`).
     - `src/constants/ConstantsAppConfig.ts` — `SWITCHABLE_ROLES`, `ROLE_TABS`, `ROLE_NAMES`, `ROLE_LANDING_ROUTES`, `SETTLEMENT_METHODS`, `AMENITY_CHOICES`, `AMENITY_KEYS`, `ISSUE_REASONS`, `ISSUE_WINDOW_SECONDS`, `ONBOARDING_TERMS`, `COMMERCIAL_PRO_PLAN`, `HELP_FAQ_ITEMS` *(never store `CHECK_IN_PIN` here; keep mock PINs strictly inside `services/__mocks__/mockData.ts`)*.
     - `src/constants/ConstantsMessages.ts` — Centralized `CONST_WELCOME_MSG` and `MESSAGES` dictionary (`onboarding`, `vehicleFit`, `vehicles`, `explore`, `bookings`, `notFound`, `notExist`, `validation`, `auth`, `booking`, `network`, `uiKit`, `navigation`, `profile`) plus `resolveApiErrorMessage()`.
     - `src/constants/ConstantsValidation.ts` — Centralized regexes (`VALIDATION_RULES`, `stripNonDigits`) and reusable Zod schemas (`vehicleFormSchema`, `phoneFormSchema`, `otpFormSchema`).
  3. **Pure Business Logic (`src/utils/`):**
     - `src/utils/formatters.ts` — `formatMoney`, `formatClock`, `formatShortTime`, `formatDuration`.
     - `src/utils/vehicleFit.ts` — `checkVehicleFit()`.
     - `src/utils/pricing.ts` — `calculateCashTotal()` (for **pre-booking estimates & live UI previews only**; backend owns the final settlement ledger), `getSpotRate()`.
     - `src/utils/spotFilters.ts` — `filterSpots()`, `AMENITY_ALIASES`.
     - `src/utils/__tests__/domainLogic.test.ts` — Port all tests from `frontend/src/lib/pullover-model.test.ts`.
* **Done Check:** `npx tsc --noEmit` passes, `MESSAGES` is exported from `@/constants/ConstantsMessages`, and all Jest tests in `domainLogic.test.ts` pass.

---

### Module 2: Core Infrastructure — Storage, Services, Middlewares & Stores
* **Kanban Priority:** `2`
* **Depends On:** Module 1 (Priority 1)
* **Blocks:** Module 3 (Priority 3)
* **Owned Folders:** `src/services/`, `src/middlewares/`, `src/store/`
* **What it does:** Sets up persistent storage, mock-first API services, request/error middlewares, and Zustand state stores.
* **Why we do this before UI:** Screens should never hold raw mock arrays or `fetch` logic directly. Separating state and services early prevents building another 2,000-line `PullOverApp.tsx` and lets all Priority 4+ feature developers code against stable service contracts and mock data independently.
* **Where it fits:** Data & state backbone connecting UI modules to local storage and future REST/WebSocket APIs.
* **Files to create:**
  - `src/services/storage.service.ts` — Typed wrappers around `react-native-mmkv` (preferences, active role) and `expo-secure-store` (auth token, PIN).
  - `src/services/api/client.ts` & `endpoints.ts` — Base HTTP client with `__DEV__`-only mock adapter; attaches `X-Request-ID` (UUID), `X-App-Version`, `X-Platform`, and `Idempotency-Key` on mutations.
  - `src/middlewares/auth.interceptor.ts`, `error.interceptor.ts` — Token injection with 401 refresh mutex, structured `ApiError` parsing (branching on `error.code` + reporting `requestId` to Sentry).
  - `src/middlewares/appState.middleware.ts` — `AppState` & `NetInfo` reconnect listener: computes `serverClockOffset`, re-syncs timers, and triggers `queryClient.invalidateQueries()` to recover missed WebSocket events.
  - `src/services/__mocks__/mockData.ts` & `devMockHandler.ts` — `__DEV__` & Jest-only mock fixtures and local API responder (`mockData.ts` is still imported by `app.store.ts` for unmigrated prototype screens in `4C`/`4F`/`5A`; production exclusion cleanup remains until those screens migrate).
  - Domain services: `auth.service.ts`, `vehicles.service.ts`, `spots.service.ts` (public discovery & reviews), `host.service.ts` (homeowner space & dashboard), `lots.service.ts` (commercial lot setup, quota & gate), `logs.service.ts` (parking logs & CSV export), `bookings.service.ts`, `chat.service.ts`, `disputes.service.ts`.
  - Zustand stores (`src/store/`): `auth.store.ts`, `role.store.ts`, `exploreFilter.store.ts`, `ui.store.ts` (client/UI state only; server entities live in TanStack Query).
* **Done Check:** Store unit tests verify role switching and filter updates; production bundle excludes `__mocks__/` once unmigrated `4C`/`4F`/`5A` screens migrate off `app.store.ts`.

---

### Module 3: Shared UI Kit & Expo Router Navigation Shell
* **Kanban Priority:** `3`
* **Depends On:** Module 1 (Priority 1), Module 2 (Priority 2)
* **Blocks:** All Priority 4 & Priority 5 feature modules
* **Owned Folders:** `src/components/`, `src/app/_layout.tsx`, `src/app/index.tsx`, route group `_layout.tsx` files
* **What it does:** Builds reusable design-system components and replaces the broken template `src/app/` routes with PullOver's 3-role navigation architecture.
* **Why we do this next:** Once this module is done, the team fans out—every developer can build their Priority 4 feature screens in isolation inside `src/modules/` and plug them into thin route wrappers with zero merge conflicts.
* **Where it fits:** The visual and navigational skeleton of the entire app.
* **Files to create/update:**
  - `src/components/AppButton.tsx` (tones: `primary`, `secondary`, `soft`, `danger`), `Card.tsx`, `Pill.tsx` (`soft`, `good`, `warning`, `blue`), `SectionTitle.tsx`, `GlassContainer.tsx` (using `expo-glass-effect` / translucent fallback), `ScreenHeader.tsx`, `NoticeBanner.tsx`, `QRCodeDisplay.tsx` (`react-native-qrcode-svg`).
  - `app.json`: Set `web.output` to `"single"` (SPA) instead of `"server"` (SSR) for mobile-first builds.
  - `src/app/_layout.tsx` — Wrap app in `GestureHandlerRootView`, `SafeAreaProvider`, `QueryClientProvider`, `BottomSheetModalProvider`, `ThemeProvider`, and `NoticeBanner`.
  - `src/app/index.tsx` — Redirect to `/onboarding` if unauthenticated (`/onboarding/terms` if terms unaccepted), or `/(driver)/explore`, `/(homeowner)/home-dashboard`, `/(commercial)/lot-dashboard` based on `role.store`.
  - Route groups: `src/app/onboarding/_layout.tsx`, `src/app/(driver)/_layout.tsx`, `src/app/(homeowner)/_layout.tsx`, `src/app/(commercial)/_layout.tsx` using Expo Router `<Tabs>` (enforcing `ROLE_TABS` per role with built-in safe-area & accessibility support).
  - `src/app/modals/role-switcher.tsx` — Shared Role Switcher modal.
* **Done Check:** App boots cleanly on iOS/Android/Web with no missing imports; switching roles swaps the 4-tab bar accurately.

---

### Module 4A: Auth & Onboarding (`modules/auth/`)
* **Kanban Priority:** `4` *(Parallelizable with 4B–4F)*
* **Depends On:** Priority 1–3
* **Blocks:** None (ends by updating `auth.store` + `role.store` and routing via `expo-router`)
* **Owned Folders:** `src/modules/auth/`, `src/app/onboarding/*`
* **What it does:** Implements the 6 existing onboarding screens (`welcome`, `phone`, `otp`, `terms`, `roles`, `subscription`) plus optional `ProfileSetupScreen` (`A7`).
* **Why it's isolated:** Onboarding is a self-contained linear flow that ends by setting `auth.store` + `role.store` and routing into the chosen role's tab group.
* **Where it fits:** Entry point for new or signed-out users (Module A in `USER_FLOWS_AND_SCREENS.md`, without requiring vehicle or Gov ID during signup).
* **Screens & Components:**
  - `WelcomeScreen`: Brand hero, trust cards, Continue with Google / Apple / Sign In CTAs *(remaining: wire real Google/Apple OAuth SDK instead of routing directly to `/onboarding/phone`)*.
  - `PhoneScreen`: +91 country prefix, `react-hook-form` + `zod` (`phoneFormSchema`) validation, Google connected status badge.
  - `OtpScreen`: 6-digit numeric input, `devMockHandler` / `authService` verification, `isMockApiEnabled()`-gated resend preview, `useScreenOwnership` guard, and `resendAvailableAt` server cooldown calculation (`OTP_RESEND_FALLBACK_SECONDS` fallback).
  - `TermsScreen`: 4 cash-only & anti-extortion/liability rules + mandatory agreement checkbox.
  - `RoleSelectionScreen`: Driver / Homeowner / Commercial Lot cards updating both `useRoleStore` and `useAuthStore.user.role`.
  - `SubscriptionScreen`: Commercial Lot `Pro Lot ₹1,999/mo` tier activation with `useScreenOwnership` guard.
  - `ProfileSetupScreen` *(planned `A7`)*: Optional skippable profile photo + small bio before entering Driver/Homeowner tabs.
  - Thin routes in `src/app/onboarding/`.
* **Data Sources:**
  - **Welcome / Google Auth:** Google OAuth SDK → `POST /api/v1/auth/google` (Backend) → tokens saved in `expo-secure-store`.
  - **Phone & OTP:** `POST /api/v1/auth/otp/send` & `/otp/verify` (Backend + external SMS Gateway) returning `resendAvailableAt` & user profile.
  - **Terms, Role & Subscription:** `POST /api/v1/users/me/terms`, `/role`, `/subscriptions` (Backend) + `MMKV` (`activeRole`). *(Mocked via `devMockHandler.ts` when `USE_MOCK_API=true`.)*
* **Done Check:** Complete onboarding flow for all 3 roles (Google/Phone -> OTP -> Terms -> Role -> optional Bio/Pro Lot) persists state cleanly and lands on `ROLE_LANDING_ROUTES[role]`.

---

### Module 4B: Driver Vehicles (`modules/vehicles/`)
* **Kanban Priority:** `4` *(Parallelizable with 4A, 4C–4F)*
* **Status:** **Complete** *(uses `vehiclesService`, `useVehicles` TanStack Query hooks, `react-hook-form` + `zod`, and Jest tests)*
* **Depends On:** Priority 1–3
* **Blocks:** None (reads/writes `vehicles.service.ts` and `selectedVehicleId` in `useRoleStore`; `Explore` & `Booking` consume that shared state)
* **Owned Folders:** `src/modules/vehicles/`, `src/app/(driver)/vehicles.tsx`, `src/app/vehicle/form.tsx`
* **What it does:** Lets drivers view, filter, add, edit, delete, and select their default car/bike for Smart Vehicle Fit checks.
* **Why split from Explore:** Vehicles has its own CRUD screens and form validation (`react-hook-form` + `zod`). Splitting it lets one teammate build Vehicles while another builds Explore in parallel without touching the same files.
* **Where it fits:** Driver Tab 3 (`Vehicles`) + Add/Edit Vehicle form.
* **Screens & Components:**
  - `VehiclesListScreen`: Filter All/Car/Bike, set default vehicle (`selectedVehicleId` in `MMKV`/store) for fit checks.
  - `VehicleFormScreen`: Add/edit/delete car or bike with plate, model, color, dimensions (`length`, `width`, `height`), explicit input accessibility labels, and `?returnTo=` redirect support for quick-add booking flows.
  - Thin routes in `src/app/(driver)/vehicles.tsx` and `src/app/vehicle/form.tsx`.
* **Data Sources:**
  - **Vehicles:** `GET/POST/PUT/DELETE /api/v1/vehicles` (Backend) + `MMKV` for `selectedVehicleId`. *(Mocked via `devMockHandler.ts` when `USE_MOCK_API=true`.)*
* **Done Check:** Adding a vehicle and setting it as default persists in `MMKV`/store, updates `selectedVehicleId`, and works both standalone and via quick-add from booking.

---

### Module 4C: Driver Explore & Spot Discovery (`modules/explore/`)
* **Kanban Priority:** `4` *(Parallelizable with 4A, 4B, 4D–4F)*
* **Depends On:** Priority 1–3
* **Blocks:** Module 5A (Booking Summary entry point via `router.push('/booking/summary?spotId=...')`)
* **Owned Folders:** `src/modules/explore/`, `src/app/(driver)/explore.tsx`, `src/app/spot/[id].tsx`, `src/app/host/[id].tsx` *(planned for `PublicProfileScreen`)*
* **What it does:** Lets drivers discover spots on a real map or list, filter by vehicle/radius/amenities, inspect spot details & upfront host contact, and inspect host/lot public profiles.
* **Why it's isolated:** Reads `selectedVehicleId` from `useRoleStore` and uses `useVehiclesQuery()` / `checkVehicleFit()` from `utils/`—no direct imports from `modules/vehicles/` or `modules/booking/`.
* **Where it fits:** Core discovery experience for Drivers (Tab 1 + Spot Details + Host/Lot Public Profile).
* **Screens & Components:**
  - `ExploreScreen`: Upgrade map placeholder to `react-native-maps` `MapView` *(requires dev build / safe Expo Go fallback)* with custom price-pill `Marker`s + virtualized list (`FlatList` currently; `@shopify/flash-list` + `useInfiniteQuery` cursor pagination planned), search bar, time-windowed geo-queries (`lat`, `lng`, `bbox`, `radiusMeters`, `startsAt`, `endsAt`), Car/Bike quick switch (showing active default vehicle), `expo-location` current-location button, and upfront `Call Owner`/`Call Lot` CTA directly on `SpotCard` (`frontend/` parity).
  - `FilterBottomSheet` (`@gorhom/bottom-sheet`, **strictly solid opaque surface — never translucent blur** per `frontend/README.md`): Vehicle type, area picker, radius slider (`0.5–5 km`), parking type (`All`/`Home`/`Commercial`), Covered/Open filter, Empty Now switch, amenities chips, duration pricing (`Hour`/`Day`/`Month`).
  - `SpotDetailsScreen`: Spot photo (`expo-image`), availability pill, Smart Vehicle Fit banner (plus **Quick Add Vehicle CTA** if no vehicle saved yet), Host/Lot card with upfront `Linking.openURL('tel:...')` and **Profile button -> `PublicProfileScreen`**, amenities, cash pricing table (`Hourly`/`Daily`/`Monthly`), rules, and sticky bottom `"Reserve with Cash"` dock (replace current preview `Alert` with `router.push('/booking/summary?spotId=...')`).
  - `PublicProfileScreen` *(planned `B11`/`C6`/`D5`)*: Host/Lot bio, phone + Call CTA upfront, response speed & cancellation reliability badges, and sortable ratings & reviews (`Ratings Taken` vs `Ratings Given` for homeowners; **Owner = star rating + tags only; Spot & Commercial Lot = one-way rating + written review**).
* **Data Sources:**
  - **Map & Coordinates:** Device GPS (`expo-location`) + Google Maps / Apple Maps tile service (`react-native-maps`).
  - **Spots, Pricing & Availability:** `GET /api/v1/spots` & `GET /api/v1/spots/:id` (Backend PostGIS geo-query) via TanStack Query (`spotsService`); phone calls open native dialer via `Linking.openURL('tel:...')`.
  - **Public Profile & Reviews:** `GET /api/v1/hosts/:id/public` (`hostService.getHostPublicProfile`) & `GET /api/v1/reviews` (`spotsService.getSpotReviews`).
* **Done Check:** Filtering by radius/EV/vehicle type updates map pins and list off `spotsService`; selecting a spot shows accurate `checkVehicleFit`, opens `PublicProfileScreen`, and routes cleanly into `BookingSummaryScreen`.

---

### Module 4D: Homeowner Operations (`modules/homeowner/`)
* **Kanban Priority:** `4` *(Parallelizable with 4A–4C, 4E, 4F)*
* **Depends On:** Priority 1–3
* **Blocks:** Module 5A/5B (links to Host Active Session / Chat)
* **Owned Folders:** `src/modules/homeowner/`, `src/app/(homeowner)/*`
* **What it does:** Implements the Homeowner dashboard (`C1`), space & pricing setup (`C2`), incoming request approval (`C3`), and parking logs & monthly cash summary (`C5`, `C7`).
* **Why it's isolated:** Homeowner (1-bay driveway, manual accept/decline, arrival grace) has completely separate routes, services (`hostService`, `logsService`), and UI from Commercial Lots and Driver Explore.
* **Where it fits:** Complete workflow for the `homeowner` role (`home-dashboard`, `space`, `home-log`, plus incoming request queue).
* **Screens & Components:**
  - `HomeDashboardScreen` (`C1`): `Empty`/`Occupied` availability toggle (auto-pauses on check-in or consecutive ignored requests), incoming request alert card with live countdown, listing preview ("Live on Explore"), response-speed & reliability trust stats (`Acceptance %`, `Cancellations`, `Rating`).
  - `IncomingRequestsScreen` (`C3`): Urgent (`10–15m`) / advance (`2–6h`) server-timestamp countdown, driver **Verified Badge**, **bio**, **cancellation reliability badge**, vehicle dimensions + `checkVehicleFit` status, Accept (unlocks Home Chat + opens Host Active Session) / Decline actions.
  - `HomeSpaceScreen` (`C2`): Map pin + Edit Pin, **Supported Vehicles (`Car Only`, `Bike Only`, `Both Car & Bike`)**, parking type, bay dimensions & height clearance, amenity switches, up to 8 `expo-image-picker` photo slots uploaded via pre-signed URLs, **Car & Bike rates across durations (`Hourly`, `Daily`, `Monthly`, `Yearly`, `Custom`)**, rules.
  - `ParkingLogScreen` (`C5` & `C7`): Monthly/today offline cash total (`Vehicles Parked · Total Cash Collected`), All/Car/Bike filter, cursor-paginated logs, CSV export trigger (`logsService.exportLogsCsv`).
* **Data Sources:**
  - **Homeowner Dashboard & Requests:** `GET /api/v1/host/dashboard`, `PATCH /api/v1/host/space/availability`, `POST /api/v1/bookings/:id/accept|decline` (Backend) + WebSocket/Push (`expo-notifications`) for incoming requests.
  - **Homeowner Space Photos:** `expo-image-picker` → pre-signed URL (`POST /api/v1/uploads/presign`) → direct `PUT` to S3/GCS Object Storage → `PUT /api/v1/host/space` (Backend).
  - **Parking Logs & CSV Export:** `GET /api/v1/logs` (`logsService.getLogs`) + `GET /api/v1/logs/export`.
* **Done Check:** Availability toggle, space setup (including Car/Bike support & height clearance), and accepting/declining a home request work cleanly with `hostService` + TanStack Query.

---

### Module 4E: Commercial Lot Operations (`modules/commercial/`)
* **Kanban Priority:** `4` *(Parallelizable with 4A–4D, 4F)*
* **Depends On:** Priority 1–3
* **Blocks:** None
* **Owned Folders:** `src/modules/commercial/`, `src/app/(commercial)/*`
* **What it does:** Implements the Commercial Lot operator dashboard (`D1`), Car/Bike quota & pricing setup (`D2`), gate QR terminal (`D3`), lot parking logs (`D4`), and plan management (`D6`).
* **Why it's isolated:** Commercial Lot (multi-bay Car/Bike Dedicated PullOver Quota, Instant Book, Gate QR terminal, no in-app chat) is completely independent of Homeowner and Driver modules (`lotsService`, `logsService`).
* **Where it fits:** Complete workflow for the `commercial` role (`lot-dashboard`, `setup`, `lot-log`, plus gate QR terminal & subscription management).
* **Screens & Components:**
  - `LotDashboardScreen` (`D1`): Verified Lot + `Instant Booking Live` badge, Car & Bike Dedicated Quota progress bars (`occupied / total` & `bays free for instant book`), Scan QR / Manual Plate buttons, Instant Booking Feed. *(Walk-in lot traffic stays untouched outside the app quota.)*
  - `LotSetupScreen` (`D2`): Supported Vehicles (`Car Only` / `Bike Only` / `Both`), Garage type + max height clearance warning, bay L × W dimensions, Quota +/- steppers (`carTotalBays`, `bikeTotalBays`), Instant Booking toggle, amenities, Car & Bike pricing tiers (`Hourly`, `Daily`, `Monthly`, `Yearly`).
  - `LotGateScreen` (`D3`): Official printable/shareable Entry/Exit Terminal `QRCodeDisplay`, Entry/Exit mode toggle, plate/driver search, Confirm Manual Entry / Confirm Manual Exit & Collect Cash.
  - `LotParkingLogScreen` (`D4`): Today/Monthly cash total, All/Car/Bike filter, plate/driver search input, quick **Confirm Exit** action on active `parked` rows, CSV ledger export.
  - `SubscriptionManagementScreen` (`D6`, accessed from Settings/Lot Dashboard): Current `Pro Lot` plan status, renewal date, and billing history/upgrade controls.
* **Data Sources:**
  - **Commercial Lot & Gate:** `GET/PUT /api/v1/lots/:id/setup`, `PATCH /api/v1/lots/:id/quota`, `POST /api/v1/lots/:id/gate-entry|exit` (`lotsService`).
  - **Parking Logs & CSV Export:** `GET /api/v1/logs` & `GET /api/v1/logs/export` (`logsService`).
* **Done Check:** Lot setup updates Car/Bike quotas; gate entry/exit decrements/frees quota accurately without touching walk-in bays.

---

### Module 4F: Profile, Trust, Settings & Gov ID Verification (`modules/profile/`)
* **Kanban Priority:** `4` *(Parallelizable with 4A–4E)*
* **Depends On:** Priority 1–3
* **Blocks:** None
* **Owned Folders:** `src/modules/profile/`, `src/app/profile/*`, `src/app/(driver|homeowner|commercial)/*profile*.tsx`, `src/app/modals/role-switcher.tsx`
* **What it does:** Implements the shared Profile hub, Settings/Help/Favourites sub-pages, Role Switcher, Trust & Sortable Ratings (`E4`), and Gov ID Verification (`E1`).
* **Why it's isolated:** Reads `auth.store`, `role.store`, `ui.store`, and `users/verifications/reviews` endpoints—does not depend on Booking, Explore, or Chat.
* **Where it fits:** Tab 4 (`profile`, `home-profile`, `lot-profile`) across Driver, Homeowner, and Commercial roles + shared `/profile/*` and `/modals/role-switcher` routes.
* **Already Built in `mobile/src/modules/profile/` (`10` screens):** `ProfileScreen`, `EditProfileScreen`, `MyRatingScreen`, `FavouritesScreen`, `PaymentsScreen`, `ReferralsScreen`, `HelpScreen`, `SettingsScreen`, `TermsReferenceScreen`, `RoleSwitcherScreen`.
* **Remaining Project Alignment & Features to Complete:**
  - **Migrate off `useAppStore`:** Move `profile`, `savedSpotIds`, `userRatings`, `paymentMethods`, and `referrals` to TanStack Query + `/api/v1/users/me`, `/reviews`, and `/favourites`.
  - **Cash-Only `PaymentsScreen` Alignment:** PullOver enforces **100% cash-at-spot settlement** for parking (`frontend/README.md`, `BRAINSTORMING.md`). Align `PaymentsScreen` to display Cash-at-Spot rules + Commercial Lot `Pro Lot` subscription receipts (`D6`) and remove or gate personal Card/UPI payment-method forms before production release.
  - **BlaBlaCar-Style Trust & Ratings (`B11`/`C6`/`E4`):** Add **Small Bio**, **Cancellation Reliability Badge** (*Rarely / Sometimes / Frequently cancels*), and upgrade `MyRatingScreen` (`E4`) with **Ratings Taken vs. Ratings Given** tabs + sorting (`Newest`, `Highest`, `Lowest`; Commercial role shows one-way Facility Reviews only).
  - **Enforce Multi-Role Edge Cases (`DECISIONS.md` 2026-12-23):** Persist `activeRole` + `roles[]` on backend profile, prompt Commercial `Pro Lot` subscription gate (`D6`) when switching to Commercial for the first time, handle cross-role push deep-linking without clearing active sessions, and prevent self-booking on own spots.
  - **`VerifyIdScreen` (`E1`, `/profile/verify`):** Document type selector (`Aadhaar`, `Driving License`, `Passport`), `expo-image-picker` / `expo-camera` front/back upload via pre-signed URLs (**never cached in `expo-image` disk cache or `MMKV`**) + selfie liveness check (`Unverified` / `Pending` / `Verified`), surfaced via CTA on Profile & Settings.
* **Data Sources:**
  - **Profile, Bio & Reviews:** `GET /api/v1/users/me` & `GET /api/v1/reviews` (Backend).
  - **Gov ID Verification:** Device Camera/Library (`expo-camera` / `expo-image-picker`) → pre-signed URL (`POST /api/v1/uploads/presign`) → direct `PUT` to S3/GCS Object Storage → `POST /api/v1/verifications` (Backend).
* **Done Check:** Gov ID verification toggles `Verified` badge across Profile; Role Switcher enforces Commercial plan gate; zero personal card/UPI booking forms remain; Profile & sub-pages use TanStack Query.

---

### Module 5A: Booking Lifecycle, Check-In, Receipt & Rating (`modules/booking/`)
* **Kanban Priority:** `5` *(Parallelizable with 5B, 5C)*
* **Depends On:** Priority 1–3 (integrates navigation from `Explore` 4C, `Vehicles` 4B, and `Homeowner` 4D via route params)
* **Blocks:** Module 5B (active session chat link), Module 5C (24h dispute link on Receipt)
* **Owned Folders:** `src/modules/booking/`, `src/app/(driver)/bookings.tsx`, `src/app/booking/[id].tsx` *(plus planned `src/app/booking/*` routes & `modals/cancel-booking.tsx`)*
* **What it does:** Handles the full reservation lifecycle from Booking Summary → Pending Request / Instant Book → Active Session (Driver & Host Check-In/QR/PIN) → Receipt → Rating & Cancellation.
* **Why Priority 5:** It contains the most complex state machine (`pending` → `confirmed` → `active` → `completed` / `cancelled` / `expired` / `no-show`), real-time countdown/elapsed timers, and receives navigation params from Explore/Homeowner.
* **Where it fits:** Shared transaction engine used by Drivers (Tab 2 + booking flow) and Homeowners (Host Active Session `C4`).
* **Screens & Components:**
  - `MyBookingsScreen` (`BookingsScreen.tsx` + `BookingCard.tsx`, already built): Segmented **3-tab layout (`Active`, `Completed`, `Cancelled`)** — upgrade from `useAppStore` to `bookingsService.getBookings` (`useInfiniteQuery` cursor pagination).
  - `BookingSummaryScreen` (`B6`, `/booking/summary?spotId=...`): Vehicle selector (or Quick-Add Vehicle redirect `?returnTo=booking`), arrival/departure duration picker (Hour/Day/Month/Custom), Smart Fit check guard, upfront Host phone + Call CTA, **Locked Agreed Cash Price** card (`Base + ₹0 Platform Fee`), free cancellation notice, and `409 Conflict` (`QUOTA_EXHAUSTED` / `SPOT_OCCUPIED`) recovery handling.
  - `PendingRequestScreen` (`B7`, `/booking/pending`): Urgent (`10–15m`) or advance (`2–6h`) live countdown (`serverClockOffset`), View Listing, **Cancel Request** (`₹0 penalty`), multi-request auto-cancel status, and auto-expiry -> `EXPIRED`.
  - `ActiveSessionScreen` (`BookingDetailsScreen.tsx` upgraded for `B8` + **`C4` Host Active Session**): Live elapsed timer, `useBookingTimer` pre-expiry warning (`15m`), Request Extension (`+30m`/`+60m`), Overstay cash preview past grace buffer, `expo-camera` QR scanner + server-verified 4-digit PIN (handles `429` lockout + **offline active ticket QR/PIN cached in `MMKV`** for basement garages), Host **20m Arrival Grace + `Release Spot / Mark No-Show`** (`C4`), upfront `Call Owner/Lot`, **Chat with Host (Home Parking only — hidden for Commercial)**, and Complete Check-Out dock.
  - `BookingCancellationModal` (`E6`, planned): Informs user whether cancellation is **within free grace** or will impact the **cancellation reliability badge** before submitting `cancelBooking` reason.
  - `ReceiptScreen` (`B10`, `/booking/receipt`): Server-returned immutable settlement ledger (`baseAmount`, `overstayAmount`, `totalAmount`), check-in/out & vehicle record, 24-hour dispute window countdown banner, Leave Rating CTA, and Report Issue (24h) CTA.
  - `RatingScreen` (`E5`, `/booking/rating`): 1–5 star selector, quick-tag chips, and optional review text (**strictly enforces `SubmitRatingInput`: `host` owner = star rating + tags only with comment box hidden; `spot`, `driver`, and `lot` = star rating + written review**).
* **Data Sources:**
  - **Bookings & Ledger:** `POST /api/v1/bookings`, `GET /api/v1/bookings`, `POST /api/v1/bookings/:id/check-in`, `/extend`, `/cancel`, `/check-out` (`bookingsService`).
  - **Real-Time Updates & Timers:** Backend WebSocket (`booking.accepted`, `booking.auto_cancelled`, `booking.expired`) + `expo-notifications` (FCM/APNs push) + `serverClockOffset` (synced from `ENDPOINTS.APP_CONFIG`).
  - **QR Scanning & Offline Ticket:** `expo-camera` reads signed QR payload → Backend verifies; active ticket QR/PIN metadata cached in `MMKV` (`appStorage.setOfflineTicket`) for underground garages (`PIN` remains in `SecureStore` only).
  - **Ratings:** `POST /api/v1/ratings` (`bookingsService.submitRating`).
* **Done Check:** End-to-end Home Request (including Host Active Session + No-Show) and Commercial Instant Book flows work off `bookingsService` with accurate background-resilient timers.

---

### Module 5B: Home Parking Chat (`modules/chat/`)
* **Kanban Priority:** `5` *(Parallelizable with 5A, 5C)*
* **Depends On:** Priority 1–3, plus route links from active Home Parking sessions (4D / 5A)
* **Blocks:** Module 5C (optional chat proof attachment on disputes)
* **Owned Folders:** `src/modules/chat/`, `src/app/*/chat*`
* **What it does:** Implements `ChatInboxScreen` (`E2`) and `ChatThreadScreen` (`E3`) for Driver ↔ Homeowner coordination.
* **Why Priority 5:** Attaches to active Home Parking bookings and enforces the Commercial Lot chat guard.
* **Where it fits:** Accessible from Driver/Homeowner Tab 4 (`chat-profile` toggle/route) and Home Active Session (`BookingDetails`).
* **Screens & Components:**
  - `ChatInboxScreen` (`E2`, **strictly guarded for Home Parking only** — hidden/blocked for `ROLES.COMMERCIAL`): Segmented filters (`All Chats`, `Active Bookings`, `Archived`), unread pill badges, verified homeowner badge.
  - `ChatThreadScreen` (`E3`): Persistent anti-dispute banner (*"Keep all pricing and arrival messages in PullOver chat to protect yourself in disputes"*), locked agreed cash rate pill, **Share Live ETA**, **platform-aware Maps directions** (`Apple Maps` / `Google Maps` via `Linking`), message bubbles with delivery state + composer.
* **Data Sources:**
  - **Chat (Home Parking Only):** `GET /api/v1/chat/threads`, `GET/POST /api/v1/chat/threads/:id/messages` (`chatService`) + WebSocket (`chat.message`) + `expo-notifications` push; navigation link opens Apple Maps / Google Maps via `Linking`.
* **Done Check:** Commercial users cannot access Chat; Home Parking Driver & Homeowner can exchange messages and share ETA cleanly.

---

### Module 5C: 24h Disputes, Report Issue Modal & Support Tickets (`modules/disputes/`)
* **Kanban Priority:** `5` *(Parallelizable with 5A, 5B)*
* **Depends On:** Priority 1–3, plus `bookingId` route param from completed `ReceiptScreen` / `MyBookingsScreen` (5A)
* **Blocks:** None
* **Owned Folders:** `src/modules/disputes/`, `src/app/modals/report-issue.tsx`, `src/app/profile/tickets.tsx` *(planned for `E8`)*
* **What it does:** Implements post-session 24-hour dispute reporting (`E7`), evidence upload, and support ticket tracking (`E8`).
* **Why Priority 5:** Triggered from completed bookings/receipts within the 24-hour dispute window.
* **Where it fits:** Shared modal (`ReportIssueModal`) opened from `ReceiptScreen`/`BookingDetailsScreen` + `SupportTicketsScreen` opened from Profile/Settings.
* **Screens & Components:**
  - `ReportIssueModal` (`E7`): 24-hour countdown badge, 5 dispute reasons (`ISSUE_REASONS`), incident notes (500-char limit), chat screenshot & photo proof upload via pre-signed URLs, automatic attachment notice for chat log & QR/PIN check-in timestamps.
  - `SupportTicketsScreen` (`E8`, planned): Track submitted/received disputes (`open` / `under_review` / `resolved`), view support resolution decisions, and surface paused auto-rating penalty status while under review.
* **Data Sources:**
  - **24h Disputes & Tickets:** Device Camera/Library (`expo-camera` / `expo-image-picker`) → pre-signed URL (`POST /api/v1/uploads/presign`) → direct `PUT` to S3/GCS Object Storage → `POST /api/v1/disputes` & ticket status endpoints (`disputesService`).
* **Done Check:** 24h dispute modal enforces `ISSUE_WINDOW_SECONDS`, attaches proof via pre-signed upload, pauses rating penalty during review, and displays ticket status in `SupportTicketsScreen`.

---

## 6. Senior Architect's Production Blueprint (Beyond the Web MVP)

The `frontend/` app is an MVP prototype running on hardcoded local state. Taking PullOver to **production on iOS & Android** requires engineering practices that the web MVP did not need. Build these into the modules from day one:

### A. Production UX & Native Ergonomics (Not Web-in-a-Wrapper)
1. **Viewport-Based Map Queries & Pin Clustering:** The MVP renders 3 static pins. In production, fetch spots by map bounding box (`onRegionChangeComplete`, debounced 300ms) and cluster dense markers so the map stays at 60fps with thousands of spots.
2. **True Gesture-Driven Bottom Sheets & Opaque Filter Rule:** Use `@gorhom/bottom-sheet` with snap points (e.g., `25%`, `55%`, `90%`) for Explore's spot list, Role Switcher, and Report Issue, and keep `FilterBottomSheet` (`B2`) on a **strictly solid opaque background** (matching `frontend/styles.css` & `frontend/README.md`).
3. **Loading, Empty, Error & Offline States on Every Screen:** Every data-driven screen (`Explore`, `Bookings`, `Parking Log`, `Chat`) must implement **Skeleton loaders**, **Pull-to-Refresh (`RefreshControl`)**, **Retry error cards**, and **clear Empty states**.
4. **Haptics & Optimistic Updates:** Use `expo-haptics` on key confirmations (check-in, booking accepted, role switch). Apply optimistic UI on Homeowner's `Empty / Occupied` toggle and Chat message sending (with retry on failure).
5. **Keyboard & Accessibility Hygiene:** Wrap forms in `KeyboardAvoidingView` (or `react-native-keyboard-controller`), enforce `44×44pt` minimum touch targets, add `accessibilityLabel`/`accessibilityRole`, and test with iOS/Android Large Text scaling.

### B. Real-Time & Basement-Garage Reliability
1. **Server-Authoritative Timestamps (Never Trust Device Clock):** Do not rely on `setInterval` counting down local integers. Store `requestExpiresAt`, `graceEndsAt`, and `checkedInAt` as **server UTC ISO timestamps**, compute remaining/elapsed time against `Date.now() + serverClockOffset`, and re-sync on `AppState` foreground resume.
2. **Idempotency Keys on Financial/State Mutations:** Parking garages often have weak 3G/4G. Send an `Idempotency-Key` (UUID) header on `createBooking`, `checkIn`, `checkOut`, and `confirmCash` so network retries never create duplicate bookings or double-decrement commercial quota.
3. **Offline Ticket Caching & Network Awareness:** Use `@react-native-community/netinfo` to show a subtle offline banner when signal drops, and cache the active booking's **QR/PIN ticket** in `MMKV` so a driver can always check in/out in an underground garage.
4. **WebSockets + Push Notification Fallback:** Use WebSockets (or SSE) for live Homeowner request alerts and Home Parking chat when foregrounded, backed by `expo-notifications` (FCM/APNs) when backgrounded or killed.

### C. Security, Trust & Cash-Marketplace Fraud Prevention
1. **Token Refresh Mutex:** In `middlewares/auth.interceptor.ts`, queue concurrent `401` requests behind a single refresh-token promise so expired tokens don't trigger 5 parallel refresh calls and log the user out.
2. **Signed Dynamic QR Payloads:** Gate/check-in QR codes should encode a short-lived signed token (`bookingId + exp + nonce`) rather than a static ID, preventing screenshot reuse.
3. **Direct-to-Storage Media Uploads:** Gov ID photos (Aadhaar/DL/selfie) and 24h dispute evidence must be compressed on-device and uploaded via **pre-signed URLs** (S3/GCS) rather than base64-encoded through the API server.
4. **Environment Separation:** Use `app.config.ts` + EAS Build profiles (`development`, `preview`, `production`) to isolate API URLs, Google OAuth client IDs, and Maps keys. Never commit secrets to JS.

### D. Performance, Observability & Release Engineering
1. **Module-Level Error Boundaries & Crash Reporting:** Integrate `@sentry/react-native` (with EAS source-map uploads) and wrap each route/module in an `ErrorBoundary` so one failing widget never crashes the entire app.
2. **Typed Product Analytics:** Add a thin `services/analytics.service.ts` interface (`track('spot_viewed')`, `track('booking_created')`) to measure conversion funnels without coupling screens to a specific vendor SDK.
3. **List & Image Optimization:** Use `expo-image` with memory/disk caching and blurhash placeholders for spot photos; use `@shopify/flash-list` (`FlashList`) for `Explore`, `Parking Log`, and `Bookings` lists.
4. **OTA Updates & Minimum-Version Gate:** Configure `expo-updates` (EAS Update) for fast JS hotfixes, plus a startup `/app-config` check that prompts users to update from the App Store / Play Store when breaking API changes ship.

### E. Backend-Driven API & Concurrency Contracts
1. **Treat Local Quota/Availability as Hints Only:** Always handle `409 Conflict` (`QUOTA_EXHAUSTED`, `SPOT_OCCUPIED`, `BOOKING_ALREADY_ACCEPTED`) by invalidating React Query caches and returning the user cleanly to Explore.
2. **Cursor Pagination Everywhere:** `Explore` (list), `My Bookings`, `Parking Log`, and `Chat` must consume `{ items, nextCursor }` via `useInfiniteQuery`—never unbounded arrays.
3. **Structured Errors & Request Tracing:** Send `X-Request-ID`, `X-App-Version`, and `X-Platform` on every request; branch error UI on machine-readable `error.code` and log `requestId` to Sentry.
4. **Server Clock Offset:** Sync `serverClockOffset = serverTime - Date.now()` from `/app-config` or auth responses so device clock skew cannot affect 15m/20m/24h timers.
5. **WebSocket Gap Recovery:** On `AppState` foreground or `NetInfo` reconnect, call `queryClient.invalidateQueries()` (or `/sync?since=...`) to catch missed state transitions.

---

## 7. Standards, Best Practices & Feature Folder Rules

To keep the codebase clean as multiple developers work in parallel, every PR must follow these rules—**and AI coding agents must activate the [`frontend-design-kb`](../.agents/skills/frontend-design-kb/SKILL.md) workspace skill** and follow [`docs/FRONTEND_DESIGN_KB.md`](./FRONTEND_DESIGN_KB.md) alongside [`AGENTS.md`](../AGENTS.md) and [`mobile/AGENTS.md`](../mobile/AGENTS.md):

### A. Common-First & No Unnecessary Files
1. **One Common Place for Constants & Messages (Zero Hardcoded Literals):** All domain string constants (`ROLES`, `VEHICLE_TYPES`, `PARKING_TYPES`, `PRICING_DURATIONS`, `BOOKING_STATUS`, `FILTER_DEFAULTS`, `API_ERROR_CODES`), storage keys (`STORAGE_KEYS`, `SECURE_KEYS`), API config/segments (`API_CONFIG`, `API_PATH_SEGMENTS`), theme colors, and user/error messages live **only** in `src/constants/` (imported directly from `@/constants/ConstantsDomain`, `@/constants/ConstantsStorageKeys`, `@/constants/ConstantsApi`, `@/constants/ConstantsTheme`, `@/constants/ConstantsAppConfig`, `@/constants/ConstantsMessages`). Never create a local `constants.ts` or `messages.ts` inside a feature module, and never hardcode role/type/status literals or repeated UI/error strings in stores, utils, services, or screens.
2. **Production Error Reporting (No `console.log` in Release):** Report unexpected errors via Sentry in `error.interceptor.ts` and `ErrorBoundary` (including `requestId`). Any temporary debug output must be gated behind `if (__DEV__)` and removed before merging; never log PII (tokens, Gov IDs, PINs).
3. **No Micro-File or Barrel Bloat:** Do not split a 20-line helper or single-use component into extra files, and avoid deep `index.ts` barrels that hurt Metro tree-shaking.

### B. Feature Folder Standard (`src/modules/<feature>/`)
1. **Allowed Subfolders Only:**
   - `screens/` — Screen-level components (e.g., `ExploreScreen.tsx`).
   - `components/` — UI pieces private to this feature. If a component is used by 2+ modules, move it to `src/components/`.
   - `hooks/` — React Query & `react-hook-form` hooks for this feature.
2. **Forbidden Inside `src/modules/<feature>/`:**
   - No local `constants.ts`, `messages.ts`, or duplicate domain `types.ts` (put shared types in `src/types/`).
   - No direct `fetch()`, `MMKV`, or `SecureStore` calls—always go through `src/services/` and `src/store/`.
   - No cross-module imports (e.g., `modules/explore/` must never import from `modules/booking/`). Navigate via `expo-router` (`router.push(...)`) and share state via `src/store/`.
3. **Thin `src/app/` Route Files:** Files in `src/app/` are routing wrappers only (5–15 lines: read route params, import and render the screen directly from `src/modules/<feature>/screens/...`).

### C. Naming & Code Quality
- **Files:** `kebab-case` or `PascalCase` matching layer convention (`SpotCard.tsx` for components/screens, `spots.service.ts` for services, `useExploreSpots.ts` for hooks).
- **TypeScript:** Strict mode, zero `any`, explicit return types on exported service/util functions.
- **UI:** Use `@/components` primitives and `@/constants` theme tokens—never hardcode hex colors in `StyleSheet.create`.

---

## 8. Verification & Team Workflow Checklist

Before marking any module complete:
1. **Typecheck:** `npx tsc --noEmit` (or `bunx tsc --noEmit`) passes with 0 errors.
2. **Lint:** `npx expo lint` (or `bun run lint`) passes.
3. **Tests:** `npm test` (or `bun run test` — not bare `bun test`) passes Jest unit tests (`utils/`, `store/`, `services/`, `middlewares/`) and `@testing-library/react-native` component tests for key user flows.
4. **Cross-Platform Check:** Verify Safe Areas, keyboard avoidance (`KeyboardAvoidingView`), offline/error states, `tel:` / Maps deep links, reduced-motion, and Dark Mode on both iOS and Android.
5. **PR Discipline:** Keep PRs scoped to one module (`feature/mobile-<module>` → `main`), with `app/` route files remaining thin wrappers and `docs/DECISIONS.md` updated before pushing.
