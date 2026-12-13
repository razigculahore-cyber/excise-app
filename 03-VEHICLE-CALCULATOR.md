# Phase 9 — Authenticated Administration
Redesign existing admin dashboard, users, roles/permissions, estimate oversight and activity logs as discovered in repository. Use searchable tables, clear status badges, safe destructive-action confirmation and real permission enforcement. Preserve audit records, account resets and existing APIs. This phase DOES NOT include Admin Login; it remains locked.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.
