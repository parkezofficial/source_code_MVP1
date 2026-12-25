# PullOver

PullOver is a parking marketplace project connecting drivers with available private and commercial parking spaces.

## Project Structure

| Directory | Description | Technology |
|---|---|---|
| `frontend/` | Existing web application (reference during migration) | React, TypeScript, Vite |
| `mobile/` | New mobile application for Android and iOS | React Native, Expo, TypeScript |

## Mobile Application Migration

We are migrating the existing PullOver web frontend to a React Native mobile application.

**Active branch:** `main` *(module PRs integrate here; initial mobile setup migrated from `feature/mobile-app-setup`)*

**Purpose:** All initial setup and development work related to the new mobile application will be carried out on this branch.

### Migration Guidelines

- Keep the existing `frontend/` application intact during migration.
- Develop the new mobile application inside `mobile/`.
- Target both Android and iOS using a shared React Native codebase.
- Reuse existing business logic wherever practical.
- Use pull requests for reviewing and merging changes into `main`.


## Documentation

- [`docs/MIGRATION_PLAN.md`](./docs/MIGRATION_PLAN.md) – Module-by-module React Native migration blueprint.
- [`docs/DECISIONS.md`](./docs/DECISIONS.md) – Shared architecture & teamwork decision log.
- [`docs/FRONTEND_DESIGN_KB.md`](./docs/FRONTEND_DESIGN_KB.md) – Frontend & mobile design knowledge base (architecture, patterns, performance & security).
- [`docs/USER_FLOWS_AND_SCREENS.md`](./docs/USER_FLOWS_AND_SCREENS.md) – User journeys and screen requirements.
- [`docs/BRAINSTORMING.md`](./docs/BRAINSTORMING.md) – Product brainstorming.