# Phase 6 — Charges, Payments and Ledger
Design accessible Add Charge, Record Payment, Transaction Details and Void Confirmation dialogs. Inspect existing APIs and use only supported operations. Validate amounts, dates and references; prevent duplicate submission. Show chronological ledger with deterministic ordering, running balances, debt vs advance states, and audit metadata. For voids, require reason where supported and retain records; do not silently change accounting behavior. Add tests for balances and voids.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
