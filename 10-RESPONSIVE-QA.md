# Executive Emerald — Master Codex Instructions
Role: principal product designer and senior frontend engineer. Implement the authenticated Excise Fee Estimator UI in ten separate phases. Approved login pages are immutable. Use existing framework, routes and data. Read 01 through 10 sequentially, execute one phase per approval, and do not automatically proceed. Establish a baseline git commit and screenshot comparison of both login pages before any changes. Scope all new CSS to authenticated application layouts.

## Design language
Deep emerald #003D32, forest #075443, primary #086B4D, accent #16A66A, soft mint #DDF5E8, ivory #F8F9F5, white #FFFFFF, text #142B27. Inter or existing compatible font, 8px spacing, accessible focus states, quiet shadows, readable financial typography.

## Non-negotiable rules
- User Login and Admin Login are approved and LOCKED: no visual, template, CSS, asset, or behavior changes. Protect frontend/templates/auth/login.html, admin_login.html, login_base.html, _login_features.html and public/static/css/login.css if present.
- Inspect the actual repository and current behavior before editing. Preserve routes, authorization, APIs, CSRF, calculations, data, and print behavior. Do not invent features or rates.
- Work only on this phase; stop and report changed files, tests run, screenshot checks, and limitations.
- Test at 1440x900, 1366x768, 768x1024, and 390x844 where browser tools exist; do not claim visual verification without screenshots.

Approved login references, protected files, and regression checks are recorded in [the login design protection instructions](excise-ui-redesign/00-MASTER-INSTRUCTIONS.md).
