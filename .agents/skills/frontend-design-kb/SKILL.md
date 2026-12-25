---
name: frontend-design-kb
description: >-
  Frontend and mobile architecture, design patterns, performance, accessibility,
  and security guidelines for PullOver (mobile/ Expo React Native and frontend/).
  Activate whenever designing, building, refactoring, or reviewing UI screens,
  components, state management, API/data hooks, navigation, or frontend performance.
---

# PullOver Frontend & Mobile Design Knowledge Base

Use this skill to apply PullOver's synthesized frontend engineering standards (from *Frontend System Design / RADIO*, *Building Micro-Frontends*, *Learning JavaScript Design Patterns*, and *Responsible JavaScript*) consistently across `mobile/` and `frontend/`.

## Full Reference

Read [docs/FRONTEND_DESIGN_KB.md](../../../docs/FRONTEND_DESIGN_KB.md) whenever making architectural decisions, designing a new feature slice, reviewing a screen/module, or optimizing performance/security.

*(Precedence: Project rules in `AGENTS.md`, `mobile/AGENTS.md`, and `docs/MIGRATION_PLAN.md` always take precedence over general web guidance.)*

## Workflow for Designing or Modifying Frontend/Mobile Features

1. **Scope with RADIO before coding:**
   - **Requirements:** Confirm functional flow, offline/flaky-network edge cases, low-end device budget, and role boundaries (e.g., Commercial Lots exclude in-app chat; client pricing functions are preview-only).
   - **State Placement:** Put remote data in **TanStack Query** (`modules/*/hooks/`), UI/session flags in **Zustand** (`src/store/`), route params in **Expo Router**, secrets/PINs in **SecureStore**, non-secret prefs in **MMKV**, and forms in **`react-hook-form` + `zod`** (`ConstantsValidation.ts`).
   - **UI Completeness:** Handle **Loading**, **Empty**, **Error + Retry**, **Offline/Stale**, and **Success** states on every data-driven screen.

2. **Enforce Modular Boundaries (Micro-Frontend Discipline):**
   - Keep `src/app/` files as thin 5–15 line route wrappers and `src/app/_layout.tsx` free of business logic.
   - Keep feature code inside `src/modules/<feature>/{screens,components,hooks}/`. Never create local `constants.ts` or `messages.ts`, and **never import across peer feature modules**.
   - Share design-system primitives via `src/components/` + `ConstantsTheme.ts`; keep single-feature widgets local until shared by 2+ modules.

3. **Apply Clean Patterns Without Bloat:**
   - Keep screens presentation-focused ("dumb" views), hooks as ViewModel/controller glue, and pure logic in `src/utils/` (100% unit-testable).
   - Use **Facade/Adapter** services (`src/services/`), **Mediator** middlewares (`src/middlewares/`), **Strategy** lookup maps (`ROLE_LANDING_ROUTES[role]`, `tone` maps), and immutable `{ ...defaults, ...options }` merging instead of duplicated `if/elif` chains or anti-patterns (Rule of Three before abstracting).
   - Import constants, validation rules, storage keys, theme tokens, and copy strictly from `src/constants/`.

4. **Guard Performance, Accessibility & Security:**
   - Respect the `16.66ms` frame / `<50ms` task budget: virtualize lists (`FlatList` currently; `FlashList` when adopted), debounce map region fetches, lazy-load heavy/native-only modules safely for Expo Go, and prefer built-in JS/Expo APIs over heavy libraries.
   - Gate mocks strictly behind `__DEV__` / Jest; never bundle `mockData.ts` unconditionally in release code.
   - Verify `>= 44×44pt` touch targets, `accessibilityRole`/`accessibilityLabel`, Dark/Light contrast, and keep tokens/PINs in `SecureStore` with zero PII in caches or logs.

## Verification

Before declaring any frontend/mobile task complete, run inside `mobile/`:
- `npx tsc --noEmit`
- `npm test`
- `npx expo lint` (or `npx eslint .` if `bun` is unavailable)

And update `docs/DECISIONS.md` when establishing or updating architectural conventions.
