# ParkEZ — Shared AI Agent Instructions

Read this file, [`docs/DECISIONS.md`](./docs/DECISIONS.md), and [`docs/MIGRATION_PLAN.md`](./docs/MIGRATION_PLAN.md) before making any changes. For mobile-specific Expo/React Native rules, also follow [`mobile/AGENTS.md`](./mobile/AGENTS.md).

## 1. Repository Structure
- `frontend/` — Web MVP prototype (product reference only; do not break).
- `mobile/` — Production React Native (Expo) application.
- `docs/MIGRATION_PLAN.md` — Module-by-module blueprint (follow priority order and strict folder ownership).
- `docs/DECISIONS.md` — Chronological log of architectural decisions, rationale, and gotchas across teammates.

## 2. Non-Negotiable Rules for All Agents
1. **Single Source of Truth:**
   - Domain & API types live only in `mobile/src/types/` (`domain.ts`, `api.ts`).
   - Non-UI constants & messages live only in `mobile/src/constants/` (`parkez.ts`, `messages.ts`). Never duplicate constants or hardcode error strings inside feature modules.
   - Colors, fonts, spacing, and radii live only in `mobile/src/constants/theme.ts` (plus `mobile/app.json` for native splash/icon backgrounds). Always use `useTheme()` or `Colors`—never hardcode hex colors in screens.
2. **Backend vs. Client Boundaries:**
   - `calculateCashTotal()` and `getSpotRate()` are for **pre-booking estimates and live UI previews only**; the backend owns the final settlement ledger.
   - Commercial Lots have **no in-app chat** (`ROLE_TABS.commercial` excludes `chat-profile`).
3. **Package Manager & Lockfile:**
   - `mobile/` uses `bun.lock`. If using `npm`, pass `--no-package-lock` so `package-lock.json` is not committed.
4. **Update `docs/DECISIONS.md`:**
   - Whenever you make a non-obvious architectural, schema, or UX decision, append a short entry to `docs/DECISIONS.md` with your name/author, what was decided, why, and what other agents must take care of.

## 3. Verification Before Finishing Any Task
Run inside `mobile/`:
```bash
npx tsc --noEmit
npm test
npx expo lint
```
All checks must pass with 0 errors before committing or opening a PR.
