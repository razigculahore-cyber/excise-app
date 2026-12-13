# Phase 8 — Service Invoices
Inspect real invoice functionality first. Implement list, editor, preview and A4 print layout only where supported. Include actual item rows, totals, statuses and actions, preserving invoice numbering and existing calculation rules. Use accessible inline validation, empty/loading states, print-specific CSS and responsive layout. Do not fabricate taxes, discounts, or payment flows.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
