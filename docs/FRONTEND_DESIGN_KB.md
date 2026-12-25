# PullOver — Frontend & Mobile Design Knowledge Base

> **Canonical Reference for Frontend Architecture, Design Patterns, Performance & Security**
>
> **Synthesized from:**
> 1. *Frontend System Design* — System Design Handbook (`https://www.systemdesignhandbook.com/guides/frontend-system-design/`)
> 2. *Building Micro-Frontends* — Luca Mezzalira (O'Reilly Media, 2021 — Chapters 1–10)
> 3. *Learning JavaScript Design Patterns* — Addy Osmani (O'Reilly Media — Chapters 1–15)
> 4. *Responsible JavaScript* — Jeremy Wagner (A Book Apart — Chapters 1–7)

> [!IMPORTANT]
> This knowledge base establishes engineering principles and architectural defaults across `mobile/` (Expo / React Native) and `frontend/` (Web MVP reference). Repository-specific rules in [`AGENTS.md`](../AGENTS.md), [`mobile/AGENTS.md`](../mobile/AGENTS.md), and [`docs/MIGRATION_PLAN.md`](./MIGRATION_PLAN.md) always take precedence if a general web guideline conflicts with Expo/React Native conventions.

---

## 1. Frontend System Design Framework (`RADIO`)

Use the **RADIO** methodology whenever designing a new screen, feature module, data flow, or refactor:

### **R — Requirements (Functional & Non-Functional)**
- **Scope core flows & explicit non-goals first** (e.g., Commercial Lots deliberately exclude in-app chat; client `calculateCashTotal()` / `getSpotRate()` are preview estimates only, never final ledger settlements).
- **Identify non-functional constraints upfront:**
  - Low/mid-tier Android & iOS hardware (CPU thermal throttling, slower JS parsing, limited RAM).
  - Intermittent / basement-garage connectivity (3G/offline transitions, duplicate tap retries).
  - Internationalization (`i18n`): keep user-facing copy externalized (`ConstantsMessages.ts`), support RTL/text expansion in flexible layouts, and format numbers/dates/currencies with `Intl` APIs rather than heavy libraries.
  - Accessibility (`44×44pt` minimum touch targets, screen-reader semantics, system font scaling, high-contrast light/dark themes).
  - Security & privacy (no Gov ID PII cached on disk; encrypted storage for tokens/PINs).

### **A — Architecture & Boundaries**
- **Keep the root shell thin:** `mobile/src/app/_layout.tsx` initializes root providers, auth hydration, lifecycle sync, and global error/notice overlays—never business domain logic.
- **Evaluate rendering & client/server weight trade-offs:**
  - *Web (`frontend/` / future web):* weigh CSR vs. SSR vs. SSG/ISR vs. Jamstack/Isomorphic rendering based on SEO, TTFB, hydration cost, and interactivity. Avoid putting heavy JS in the critical path for static or content-first views.
  - *Fat client vs. thin client:* favor server-authoritative rules/state for cross-platform consistency (mobile + web), keeping only offline-critical assets (like active QR/PIN tickets) and responsive UI previews on the client.
  - *Mobile (`mobile/`):* render native primitives cleanly inside thin Expo Router route wrappers (`src/app/`) delegating to feature modules (`src/modules/<feature>/`).

### **D — Data, Caching, Normalization & Real-Time**
Never dump every piece of state into one monolithic global store. Assign each datum to its proper layer:

| State Layer | What Belongs Here | PullOver Implementation |
| :--- | :--- | :--- |
| **Server State** | Remote entities, lists, reviews, bookings, logs | `@tanstack/react-query` hooks in `modules/*/hooks/` calling `src/services/` (stale-while-revalidate, cursor pagination `{ items, nextCursor }`, `409` invalidation) |
| **Client / UI State** | Active role, auth session flags, selected vehicle ID, explore filter state, UI notices, theme/notification prefs | Modular Zustand stores in `src/store/` (`auth.store.ts`, `role.store.ts`, `exploreFilter.store.ts`, `ui.store.ts`) |
| **Navigation / URL State** | Active tab, entity IDs (`?id=`, `?spotId=`), modal parameters | Expo Router route segments & `useLocalSearchParams()` |
| **Local Persistence** | Fast non-secret prefs vs. encrypted credentials | `storage.service.ts`: **MMKV** for prefs/active role/offline ticket metadata; **SecureStore** for JWT tokens and check-in PINs; **zero disk cache** for Gov ID PII |
| **Ephemeral Form / View State** | Draft inputs, field errors, local accordion/sheet open state | `react-hook-form` + `zod` schemas in `ConstantsValidation.ts`, or local `useState` |

- **Normalization vs. Denormalized Cache:** When multiple screens mutate shared relational entities independently, normalize lookup tables (`byId` maps) to prevent stale/divergent copies; otherwise let TanStack Query's key-based cache + targeted invalidation handle server state without premature boilerplate.
- **Real-Time Sync (WebSockets / SSE / Push):** Prefer persistent WebSockets (`wss://`) or SSE over polling for live booking requests and Home Parking chat; implement exponential backoff on reconnect, heartbeat/keepalive awareness, push-notification fallback (`expo-notifications`), and **gap recovery** (`queryClient.invalidateQueries()` on `AppState` foreground / `NetInfo` reconnect).
- **Server-authoritative time:** Drive countdowns and expiry windows from server ISO timestamps (`requestExpiresAt`, `graceEndsAt`, `checkedInAt`) adjusted by `serverClockOffset`, resynced via `AppState` foreground / `NetInfo` reconnect (`appState.middleware.ts`).
- **Mutation safety:** Attach `Idempotency-Key` headers on booking/gate/check-in mutations (`apiClient`), and handle optimistic updates with clean rollback + cache invalidation.

### **I — Interfaces & UX States**
Every data-driven screen must explicitly design and render **all five states**:
1. **Loading** (skeleton placeholders / `ActivityIndicator`—never blank flashes).
2. **Empty** (clear guidance + primary CTA when no items exist).
3. **Error** (humanized message from `ConstantsMessages.ts` + working Retry action).
4. **Offline / Stale** (graceful degraded state, e.g., cached active QR/PIN ticket in underground garages).
5. **Success / Populated** (clean hierarchy, `tabular-nums` for prices/timers, predictable layout stability).

- **Virtualization for large data:** Always use windowing (`@shopify/flash-list` `FlashList` on mobile, virtualized lists on web) for unbounded feeds/logs/spot lists so only visible rows mount and recycle cleanly without losing scroll position.

### **O — Operations & Observability**
- Wrap modules/routes with error boundaries; report unexpected `5xx` and runtime crashes to Sentry with `X-Request-ID` (never log tokens, Gov IDs, or PINs).
- Define performance budgets, lint/typecheck/test gates, and incremental rollout levers (feature flags, canary/OTA updates, forced-minimum-version check via `/app-config`).

---

## 2. Modular Architecture, Delivery & Governance (*Building Micro-Frontends*)

Even in a single mobile repository (`mobile/`), scaling across parallel teammates requires **micro-frontend / modular-monolith discipline**:

### **Core Architectural Principles (Ch. 1–3)**
1. **Model Around Business Domains (DDD):** Partition features by bounded context (`auth`, `explore`, `vehicles`, `booking`, `homeowner`, `commercial`, `chat`, `profile`, `disputes`) categorized as Core, Supporting, or Generic subdomains—never by dumping screens into giant shared folders. Base domain splits on real user journeys and behavioral data, not guesses.
2. **Hide Implementation Details Behind Contracts:** Modules expose navigation routes and rely on typed contracts (`TypesDomain.ts`, `TypesApi.ts`, `src/services/*.service.ts`). Internal components and hooks remain private inside `modules/<feature>/`.
3. **Zero Cross-Module Imports & Unidirectional Dependencies:** Peer modules (`modules/explore`, `modules/booking`, `modules/vehicles`) **never import from each other**. Keep host/shell-to-module dependencies strictly unidirectional (never bidirectional coupling). Communicate via:
   - Navigation routes & query/search params (`expo-router` for ephemeral IDs/data)
   - Shared client stores (`src/store/`)
   - Server-state cache invalidation (`queryClient.invalidateQueries`) or typed/frozen pub-sub events (buffering/replaying early events if listeners mount asynchronously)
4. **Decentralize Feature Ownership with Guardrails:** Feature teams/developers own their module slice end-to-end inside shared architectural guardrails (types, constants, theme, lint/test gates).
5. **Isolate Failures ("Everything Fails, All the Time"):** A failing widget or unreachable module must degrade gracefully (module ErrorBoundary + fallback UI) without taking down the shell or sibling flows.
6. **Avoid Premature Abstraction:** Do not extract a helper or UI component into `src/components/` or `src/utils/` just for hypothetical reuse; promote only when genuinely shared by 2+ modules or clearly domain-wide.

### **Decisions Framework & Architecture Trade-offs (Ch. 3–5, 9)**
Evaluate every architectural slice across the 4 pillars—**Define** (Vertical vs. Horizontal split), **Compose** (Client, Edge, Server), **Route** (Global shell vs. Local module routes), and **Communicate** (Events/Query params/Storage)—optimizing for the **"least worst" trade-off** across 8 characteristics: **Deployability, Modularity, Simplicity, Testability, Performance, Developer Experience (DX), Scalability, and Coordination**.

- **Vertical Split in PullOver:** PullOver uses a **vertical-split** model by role & domain (`(driver)/`, `(homeowner)/`, `(commercial)/`, `onboarding/`), where a thin application shell mounts one active workspace/screen flow at a time.
- **Application Shell Discipline:** `src/app/_layout.tsx` and `src/app/index.tsx` handle only root providers, theme, startup auth hydration, global notices, and initial role routing. Never put feature business logic in the shell—coupling features through the shell creates a **distributed monolith**.
- **Design System vs. Feature Components:**
  - Build-time **Design System** primitives (`src/components/` + `ConstantsTheme.ts`) are embedded across all modules for visual consistency.
  - Feature-specific widgets (`SpotCard`, `BookingCard`, `ProfileMenuRow`) stay encapsulated inside `modules/<feature>/components/`.
  - High-churn cross-cutting features (or legacy migrations) can sit behind an **Adapter / Anti-Corruption Layer** so legacy details never leak into the shell.

### **Backend Integration Patterns (Ch. 8)**
- **Service Dictionary / Centralized Endpoint Registry:** Centralize API endpoints (`src/services/api/endpoints.ts` + `ConstantsApi.ts`) with explicit API versioning (`/api/v1/*`) rather than scattering raw URLs across UI screens.
- **API Gateway & BFF (Backend for Frontend):** Use gateways for cross-cutting concerns (token verification, rate limiting, observability) and BFF/mobile-shaped DTOs (`PublicSpotDTO` vs. `HostSpaceDTO` vs. `CommercialLotDTO`) to minimize client-server chatter and hide internal backend complexity.
- **Strangler Fig Pattern:** Migrate legacy UI or prototype state (`frontend/` → `mobile/`, `useAppStore` → TanStack Query + Module 2 services) incrementally slice-by-slice with coexistence safety rather than risky big-bang rewrites.

### **CI/CD Automation, Fitness Functions & Rollout (Ch. 6–7)**
- **Fast Feedback Loops & Early Defect Catching:** Catching bugs in development is exponentially cheaper than in production (`~25×` cost difference cited by NIST). Keep CI/verification checks fast (`< 8–10 min`), parallelize independent test suites, and iterate on DX/tooling regularly.
- **Version Control & Testing Strategy:** PullOver uses a trunk-friendly monorepo (`frontend/` + `mobile/` + `docs/`) combining unit tests (pure logic/stores/services), component tests (`@testing-library/react-native`), and critical-path end-to-end verification across environments (`dev`, `staging`, `prod`).
- **Fitness Functions (Automated Architectural Guardrails):** Enforce measurable invariants automatically in CI/local checks:
  - Type safety (`npx tsc --noEmit`) & lint rules (`npx expo lint` / `npx eslint .`)
  - Unit & component test suites (`npm test`)
  - Cyclomatic complexity awareness (keep branching shallow—refactor functions with high branch counts)
  - Bundle size & dependency discipline (`__DEV__`-gated mocks excluded from production, single design-system token source)
- **Safe Deployment Strategies:** Prefer **Blue-Green**, **Canary releases** (gradual traffic/version rollout monitored by error telemetry), or **EAS OTA / minimum-version gates** over unmonitored big-bang drops.

### **Organization, Cognitive Load & Communication (Ch. 10)**
- **Conway's Law & Inverse Conway Maneuver:** System architecture mirrors team communication paths. Organize module boundaries and team ownership around cohesive user journeys/subdomains to minimize cross-team blocking dependencies.
- **Manage Cognitive Load:** When a subdomain grows overly complex (too many permutations or 24/7 operational risk), split it cleanly along user journeys rather than overloading one module.
- **Lightweight Written Governance:** Prevent tribal-knowledge silos and align distributed teammates using:
  - **Working Backward (`PR/FAQ`)** / flow specs before heavy implementation (`docs/USER_FLOWS_AND_SCREENS.md`).
  - **RFCs** for proposing cross-cutting changes or API contract updates.
  - **ADRs** (`docs/DECISIONS.md`) recording every decision's **Author, Decision, Why, and Take Care Of** context.

---

## 3. JavaScript & UI Design Patterns (*Learning JavaScript Design Patterns*)

### **Pattern Selection Rules & Anti-Patterns (Ch. 1–8, 15)**
- **The Rule of Three & Pragmatism:** A solution earns pattern status only when it demonstrates *Fitness of purpose*, *Usefulness*, and *Wider applicability*. Never force a design pattern where straightforward functions/hooks are clearer—pattern misuse hurts readability and testability.
- **Anti-Patterns to Reject Immediately:**
  - Polluting global scope or mutating built-in prototypes (`Object.prototype`).
  - Passing strings to `setTimeout`/`setInterval` (implicit `eval`).
  - Building markup via manual string concatenation / `document.write` or attaching inline JS handlers on web.
  - Mixing `fetch()`, `MMKV`, regex validation, and UI markup inside a single screen component, or duplicating `if/elif` trees instead of extracting shared helpers/lookup maps.

### **Core Pattern Catalog Mapped to PullOver (Ch. 7–14)**

| Category | Pattern | Purpose & When to Use in PullOver |
| :--- | :--- | :--- |
| **Module / Scope** | **ES Module / Revealing Module & Namespacing** | Encapsulate private helpers inside a file and export only a minimal, static, tree-shakeable public API (`vehicles.service.ts`, `useVehicles.ts`). On legacy/global web scripts, prefer nested object namespacing or IIFE closures over global variables; in modern TypeScript, use ES modules cleanly without circular dependencies or deep `index.ts` barrel re-exports. |
| **Creational** | **Constructor, Prototype & Builder** | Share behavior via prototypes/classes rather than duplicating per-instance closures; clone/derive defaults cleanly (`Object.create` / object spread); separate multi-step complex construction from its representation (`buildVehicleFormDefaults`). |
| **Creational** | **Factory / Abstract Factory** | Centralize conditional object/payload creation (`toVehiclePayload`, `createApiError`, variant renderers) instead of scattering instantiation branches across UI code. |
| **Creational** | **Singleton** *(use sparingly)* | Restrict strictly to shared infrastructure coordinators needing single-instance consistency (`QueryClient`, `apiClient`, `refreshAccessTokenWithMutex`, `storage.service.ts` MMKV instance). Never use global singletons to bypass proper state layers. |
| **Structural** | **Facade** | Provide a simple, task-oriented API hiding complex internals (`apiClient` hides timeouts, `Idempotency-Key`, `X-Request-ID`, `401` refresh; `storage.service.ts` hides MMKV/SecureStore/Web fallbacks). |
| **Structural** | **Adapter** | Translate incompatible or environment-specific interfaces into stable contracts (`devMockHandler.ts` adapting REST endpoints in `__DEV__`; DTO mappers; `resolveApiErrorMessage()`). |
| **Structural** | **Decorator & Best Options Pattern** | Layer cross-cutting behavior dynamically without subclassing (React Query hooks wrapping services with caching/notices; `zodResolver` wrapping forms; `GlassContainer`/`ThemedView`). For configurable components/utilities, merge **immutable defaults → global config → per-instance props** (`{ ...DEFAULTS, ...props }`) rather than mutating shared option objects. |
| **Structural** | **Composite & Iterator** | Treat single elements and collections uniformly where helpful, and iterate aggregates cleanly via standard iterators (`Array` methods / generators) without exposing internal storage structures. |
| **Structural** | **Flyweight & Lazy Initialization** | Split **intrinsic** (shared immutable) state from **extrinsic** (per-instance) state: share `Colors`/`Typography`/`ConstantsAppConfig` tokens and list-cell recycling (`FlashList`) instead of allocating heavy per-item objects/listeners; defer expensive initialization until first use (`getKv()` lazy-loading MMKV). |
| **Structural** | **Proxy** | Wrap access to control context, caching, authorization, or validation (`auth.interceptor.ts` injecting Bearer headers; `Proxy`/wrapper guards). |
| **Behavioral** | **Observer / Pub-Sub** | Decouple producers from consumers (`TanStack Query` cache observers, Zustand selector subscriptions, `AppState`/`NetInfo` lifecycle listeners, WebSocket event handlers). Always unsubscribe on unmount. |
| **Behavioral** | **Mediator** | Route multi-module reactions through a central coordinator (`useUiStore` + `NoticeBanner`; `appState.middleware.ts` resyncing clocks & invalidating queries) so peer modules never couple directly. |
| **Behavioral** | **Strategy, State & Command** | Replace long `if/elif` chains with uniform strategy maps (`ROLE_LANDING_ROUTES[role]`, `ROLE_TABS[role]`, `tone` variant maps, pricing tables in `getSpotRate()`); model strict booking lifecycles explicitly (`BOOKING_STATUS`); encapsulate mutations as self-contained idempotent commands (`useCreateVehicleMutation`, `submitRating`). |

### **MV* Separation (Ch. 11: MVC vs. MVP vs. MVVM)**
- Keep **Views / Screens** (`screens/*.tsx`) "dumb"—focused on rendering props, handling user events, and delegating logic.
- Keep **Hooks / ViewModels** (`hooks/*.ts`) as the ViewModel/controller bridge: transforming raw model/DTO data (timestamps, currency, fit results) into display-ready state, managing form bindings, and invoking service commands.
- Keep **Domain Models & Pure Logic** (`types/`, `utils/`) independent of UI frameworks so business rules remain 100% unit-testable.

---

## 4. Responsible JavaScript, Performance & Security (*Responsible JavaScript*)

### **Core Ethos: Priority of Constituencies (Ch. 1–2)**
> *Users over authors over implementors over specifiers over theoretical purity.*

Always design, test, and profile for **budget mobile devices** (limited RAM, passive cooling & CPU thermal throttling) and **slow/congested networks**—never assume flagship hardware or fiber Wi-Fi.

### **Performance Metrics, Main Thread & Budgets (Ch. 1, 3, 6)**
- **Frame & Task Budgets:**
  - `16.66ms` per frame at 60fps (`~10ms` work target for smooth scrolling and animations).
  - **Long Task threshold:** Any JS task exceeding **`50ms`** blocks input and harms responsiveness (`TBT`, `FID`, `INP`).
  - **`100ms` perception rule:** Total input-to-visual-response under `100ms` feels instantaneous.
- **Measure Both Lab and Field (at High Percentiles):** Track synthetic baselines (Lighthouse / WebPageTest / Chrome Performance & Coverage tools) *and* real-user telemetry focusing on **p75/p95**, not misleading averages.
- **Mobile & Web Execution:**
  - Move heavy/continuous animations off the JS main thread (`react-native-reanimated` worklets), virtualize long lists (`FlashList`), debounce map region queries (~300ms), and defer non-urgent work (`InteractionManager` / `requestIdleCallback` with `idle-until-urgent` fallback on web).
  - Replace scroll/visibility polling loops with browser **Observer APIs** (`IntersectionObserver`, `ResizeObserver`, `MutationObserver`, `PerformanceObserver`) or native event callbacks.
  - Prevent layout shifts (`CLS <= 0.1` on web; explicit image dimensions, aspect ratios, and skeleton placeholders on mobile).
  - Offload heavy CPU/binary parsing to Web Workers on web (or native/background threads on mobile) when UI responsiveness is at stake.

### **Payload, Dependencies & Toolchain Hygiene (Ch. 2, 4, 5)**
- **Platform Over Libraries:** Prefer built-in JS/platform APIs (`Array.prototype.map/filter/reduce`, `Object.keys/values/entries`, `Intl.*`) and native HTML/CSS (`loading="lazy"`, CSS Grid/Flexbox, native `<form>`/`<details>`) over heavy utility libraries (`lodash`, `moment`, JS layout/accordion clones).
- **Preserve Tree Shaking & Static Analysis:** Write static ES modules (`import`/`export`) without CommonJS dynamic exports or deep `index.ts` barrel re-exports; keep bundler/transpiler targets tight (avoid transforming features already supported natively, and never ship experimental TC39 stage proposals in production transpiler configs).
- **Code Splitting & Opportunistic Preloading:** Split non-critical code with dynamic `import()` and preload on user intent (e.g., input focus) rather than blocking initial boot. Lazy-load native-only modules in mobile safely (`getKv()` lazy-requiring `react-native-mmkv` for Expo Go compatibility; lazy `expo-glass-effect`).
- **Externalize / Deduplicate Shared Dependencies:** Avoid bundling duplicate copies of core libraries across shared modules or packages.

### **Network, Caching & Data Conservation (Ch. 2, 4)**
- **HTTP & Asset Caching:** Self-host static assets on your primary origin/CDN to avoid extra DNS/TCP/TLS handshakes (browsers partition cache by primary origin, so public CDNs don't give cross-site cache hits); version static bundles with content hashes and long-lived `Cache-Control: max-age=31536000, immutable`.
- **Save-Data & Offline Resilience:** Respect constrained connections (`Save-Data` / `prefers-reduced-data` / in-app low-data controls on media), cursor-paginate lists (`useInfiniteQuery`), upload compressed media via pre-signed S3/GCS URLs instead of base64 API payloads, and cache active booking QR/PIN tickets locally for underground garages.
- **Service Workers (Web):** For resilient web experiences, combine precached shell partials, `navigationPreload`, streaming responses, and cache-first versioned static assets.

### **Third-Party Scripts, Accessibility & Security (Ch. 7)**
- **Audit Every Dependency & Third-Party Tool ("Cuckoo Wasp Rule"):** Every external SDK or script adds bundle, memory, CPU, and supply-chain risk.
  - Replace heavy third-party widgets (chat embeds, heatmaps/session-replay CPU hogs, client-side render-blocking A/B scripts) with lightweight native links, server-side experiments, or lightweight first-party event telemetry.
  - When third-party scripts/embeds are unavoidable on web: self-host if permitted, use `rel="preconnect"` (never `rel="preload"`, which starves critical first-party assets), lazy-load below-the-fold embeds via `loading="lazy"` or `IntersectionObserver` with `min-height` placeholders, and inspect request chains.
- **Real Accessibility, Never Overlays:** Third-party accessibility overlays hurt both assistive-tech usability and main-thread performance. Build real accessibility natively (`accessibilityRole`, `accessibilityLabel`, `44×44pt` targets, scalable typography, WCAG contrast in Light & Dark themes).
- **Web Security (`frontend/`):**
  - Never inject unsanitized HTML (`dangerouslySetInnerHTML` / `innerHTML`)—prevent **XSS**.
  - Prefer `HttpOnly; Secure; SameSite` cookies for session tokens when served via a backend (over `localStorage`, which is XSS-readable), paired with CSRF protections.
  - Enforce strict `Content-Security-Policy` (`default-src 'self' https:`, explicit `script-src` with nonces instead of `'unsafe-inline'`, explicit `connect-src`, rolled out safely via `Content-Security-Policy-Report-Only` + `report-to`).
- **Mobile Security (`mobile/`):**
  - Store JWT tokens and check-in PINs strictly in `expo-secure-store` (encrypted keychain/keystore), never in `MMKV` or plain state logs.
  - Never log tokens, Gov IDs, PINs, or PII in Sentry reports or `__DEV__` logs.

---

## 5. PullOver Architecture Map & Design Review Checklist

### **Quick Mapping: Principles → PullOver Files**

| Concept | PullOver Source of Truth |
| :--- | :--- |
| **Domain Constants & Statuses** | [`mobile/src/constants/ConstantsDomain.ts`](../mobile/src/constants/ConstantsDomain.ts) |
| **API Config & Validation Schemas** | [`mobile/src/constants/ConstantsApi.ts`](../mobile/src/constants/ConstantsApi.ts), [`mobile/src/constants/ConstantsValidation.ts`](../mobile/src/constants/ConstantsValidation.ts) |
| **Storage Keys & Copy/Errors** | [`mobile/src/constants/ConstantsStorageKeys.ts`](../mobile/src/constants/ConstantsStorageKeys.ts), [`mobile/src/constants/ConstantsMessages.ts`](../mobile/src/constants/ConstantsMessages.ts) |
| **Theme Tokens (Light/Dark)** | [`mobile/src/constants/ConstantsTheme.ts`](../mobile/src/constants/ConstantsTheme.ts) |
| **Types & API DTOs** | [`mobile/src/types/TypesDomain.ts`](../mobile/src/types/TypesDomain.ts), [`mobile/src/types/TypesApi.ts`](../mobile/src/types/TypesApi.ts) |
| **Pure Logic (Fit, Pricing, Filters)** | [`mobile/src/utils/`](../mobile/src/utils/) |
| **Facades, Client & Storage** | [`mobile/src/services/`](../mobile/src/services/) (`api/client.ts`, `api/endpoints.ts`, `storage.service.ts`) |
| **Auth/Error/Lifecycle Mediators** | [`mobile/src/middlewares/`](../mobile/src/middlewares/) (`auth.interceptor.ts`, `error.interceptor.ts`, `appState.middleware.ts`) |
| **Client UI Stores** | [`mobile/src/store/`](../mobile/src/store/) |
| **Design System Primitives** | [`mobile/src/components/`](../mobile/src/components/) |
| **Bounded Feature Modules** | [`mobile/src/modules/`](../mobile/src/modules/) (`screens/`, `components/`, `hooks/` only) |
| **Thin App Shell & Routes** | [`mobile/src/app/`](../mobile/src/app/) |
| **Decision Log (ADRs)** | [`docs/DECISIONS.md`](./DECISIONS.md) |

### **Pre-Merge Design & Architecture Checklist**
- [ ] **RADIO:** Functional, `i18n`/copy centralization, and all 5 UI states handled; state placed in the right layer (Query vs. Zustand vs. Router vs. SecureStore/MMKV); WebSockets/real-time paths handle reconnect + gap invalidation.
- [ ] **Boundaries:** No cross-module imports (`modules/A` → `modules/B`); `src/app/` files stay thin route wrappers; no business logic in `_layout.tsx`; unidirectional host→module dependencies.
- [ ] **Single Source of Truth:** Zero inline hex colors, status literals, storage keys, API paths, or hardcoded user/error copy; reuse existing `@/components` & helpers (Rule of Three before abstracting).
- [ ] **Patterns & Anti-Patterns:** Screens stay presentation-focused; hooks act as ViewModel/controller glue; pure calculations live in `src/utils/` with unit tests; variants use lookup maps instead of `if/elif` trees; immutable `{ ...defaults, ...options }` merging; shallow branch complexity.
- [ ] **Performance:** No heavy startup imports, no unvirtualized long lists, no heavy new npm dependencies where built-ins/Expo SDK suffice; `__mocks__` strictly `__DEV__`/test-gated.
- [ ] **Accessibility & Security:** Touch targets `>= 44×44pt`, semantic labels/roles, dark-mode contrast verified; secrets in `SecureStore` only, zero PII in logs/caches; strict CSP/XSS hygiene on web.
- [ ] **Verification & Governance:** `npx tsc --noEmit`, `npm test`, and `npx expo lint` (or `npx eslint .`) pass with 0 errors, and `docs/DECISIONS.md` (ADR) is updated.
