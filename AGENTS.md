# PullOver — Shared AI Agent Instructions

Read this file, [`docs/DECISIONS.md`](./docs/DECISIONS.md), and [`docs/MIGRATION_PLAN.md`](./docs/MIGRATION_PLAN.md) **at the start of every task (especially right after `git pull`)** before making any changes. Whenever designing, building, refactoring, or reviewing any UI screen, component, state store, data hook, navigation flow, or performance/security fix in `mobile/` or `frontend/`, **activate the [`frontend-design-kb`](./.agents/skills/frontend-design-kb/SKILL.md) workspace skill** and follow [`docs/FRONTEND_DESIGN_KB.md`](./docs/FRONTEND_DESIGN_KB.md). Also follow [`mobile/AGENTS.md`](./mobile/AGENTS.md) for Expo/React Native rules and [`frontend/AGENTS.md`](./frontend/AGENTS.md) for web prototype rules.

## 1. Repository Structure
- `frontend/` — Web MVP prototype (product reference only; do not break).
- `mobile/` — Production React Native (Expo) application.
- `docs/MIGRATION_PLAN.md` — Module-by-module blueprint (follow priority order and strict folder ownership).
- `docs/DECISIONS.md` — Chronological log of architectural decisions, rationale, and gotchas across teammates.
- `docs/FRONTEND_DESIGN_KB.md` — Frontend & mobile design knowledge base (RADIO, modular boundaries, JS/UI patterns, performance, accessibility & security).
- `.agents/skills/frontend-design-kb/` — Workspace skill loading the frontend design KB on demand for UI/architecture tasks.

## 2. Non-Negotiable Rules for All Agents
1. **Single Source of Truth:**
   - Domain & API types live only in `mobile/src/types/` (`TypesDomain.ts`, `TypesApi.ts`).
   - Non-UI constants & messages live only in `mobile/src/constants/` (`ConstantsDomain.ts`, `ConstantsStorageKeys.ts`, `ConstantsApi.ts`, `ConstantsAppConfig.ts`, `ConstantsMessages.ts`, `ConstantsValidation.ts`). Never duplicate constants or hardcode role/type/status string literals, storage keys, validation regexes, or user/error strings inside stores, services, utils, or feature modules.
   - Colors, fonts, spacing, and radii live only in `mobile/src/constants/ConstantsTheme.ts` (plus `mobile/app.json` for native splash/icon backgrounds). Always use `useTheme()` or `Colors`—never hardcode hex colors in screens.
2. **Backend vs. Client Boundaries:**
   - `calculateCashTotal()` and `getSpotRate()` are for **pre-booking estimates and live UI previews only**; the backend owns the final settlement ledger.
   - Commercial Lots have **no in-app chat** (`ROLE_TABS.commercial` excludes `chat-profile`).
   - `mobile/src/store/app.store.ts` temporarily imports `mobile/src/services/__mocks__/mockData.ts` for prototype UI screens; when migrating Module 4–5 screens to TanStack Query + Module 2 services, remove that import (or gate it behind `__DEV__`) so `__mocks__/` is excluded from production builds.
3. **Package Manager & Lockfile:**
   - `mobile/` uses `bun.lock`. If using `npm`, pass `--no-package-lock` so `package-lock.json` is not committed.
4. **Documentation & Comments:**
   - Everything we code (types/DTOs, constants, services, stores, middlewares, hooks, utils, and non-trivial UI components/screens) must include a short, clear comment (JSDoc or inline) explaining **what** it does and **why** it exists—including why any fields are omitted or constrained (e.g., server-owned `id`/`updatedAt` or live occupancy counters in `Omit<...>`).
5. **Mandatory Pull-to-Push Sync Workflow (`docs/DECISIONS.md` & Shared Docs):**
   - **On `git pull` / Start of Task:** Always read the latest [`docs/DECISIONS.md`](./docs/DECISIONS.md) and [`docs/MIGRATION_PLAN.md`](./docs/MIGRATION_PLAN.md) first so you understand what teammates built, why, and what constraints apply.
   - **Before `git push` / Opening a PR:** Every time you complete a task or feature, you **must** update [`docs/DECISIONS.md`](./docs/DECISIONS.md) (at the top) before pushing with:
     - **Author / Teammate** name
     - **Decision** (what was built, changed, or decided)
     - **Why** (rationale / trade-offs)
     - **Take Care Of** (gotchas, conventions, or files other agents must preserve)
   - If your work changes project structure, module status, or setup commands, also update `AGENTS.md`, `docs/MIGRATION_PLAN.md`, and `README.md` before pushing so every teammate's agent stays in sync.

## 3. Verification Before Finishing Any Task
Run inside `mobile/`:
```bash
npx tsc --noEmit
npm test
npx expo lint
```
All checks must pass with 0 errors, and `docs/DECISIONS.md` (plus any affected shared docs) must be updated **before committing or pushing**.
