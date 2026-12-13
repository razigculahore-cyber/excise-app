# Phase 1 — Design System
Inspect frontend architecture. Define app-scoped color, typography, spacing, radii, elevation and responsive tokens. Build reusable buttons, form fields, selects, search, badges, alerts, tables, pagination, cards, dialogs, empty/loading/error states and focus/disabled variants. Create a component preview using existing project conventions; no application screen redesign yet. Check contrast WCAG AA and reduced motion. Avoid dependencies unless essential.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
