# Phase 7 — Printable Statements
Create A4 portrait customer statement with business header from real configuration, customer details, statement period, chronological transactions, running balance and verified summary. Hide app navigation when printing; repeat table headers and prevent broken transaction rows. Support multi-page print and long descriptions. Do not invent official seals, signatures or business details. Verify print preview.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
