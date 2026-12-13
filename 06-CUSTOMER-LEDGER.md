# Phase 10 — Responsive and Regression QA
Run existing build/lint/test commands. Test key workflows and accessibility at 1920x1080, 1440x900, 1366x768, 1024x768, 768x1024, 390x844 and 360x800 where possible. Inspect overflow, spacing, keyboard focus, error states, permissions, financial totals and print output. Compare baseline screenshots of approved User Login and Admin Login for zero regression. Report executed checks, failures, screenshots, files changed and remaining limitations.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
