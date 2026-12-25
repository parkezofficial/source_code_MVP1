## Workspace Skills & Frontend Design Knowledge Base

- **Activate the [`frontend-design-kb`](../.agents/skills/frontend-design-kb/SKILL.md) skill** when reviewing or modifying `frontend/` UI components, performance, accessibility, or web security (XSS/CSP), and consult [`../docs/FRONTEND_DESIGN_KB.md`](../docs/FRONTEND_DESIGN_KB.md).
- Keep the existing `frontend/` prototype intact per [`../AGENTS.md`](../AGENTS.md); apply full production modularization inside `mobile/`.

## Project architecture

- Keep PullOver's cross-role simulation in the home route with shared, testable rules in `src/lib/pullover-model.ts`; local state is intentional because this is a seeded prototype without connected services.
