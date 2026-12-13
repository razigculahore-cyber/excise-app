# Phase 1 customer accounts

Implemented on the existing Flask API and Next.js App Router. No Django project,
authentication replacement, fee-rule changes, commits, pushes, deployments, or
production schema writes were performed.

## What is available

- `/accounts`: private customers, search, archived filter, balances, pagination,
  duplicate warnings, and CSV export.
- `/accounts/[id]`: edit/archive/delete empty customers, charges, payments,
  running register, reason-required voids, and statement/CSV links.
- `/business`: per-user business name, address, phone, and NTN.
- `/print/accounts/[id]/statement`: navigation-free A4 account statement.
- `/api/office/`: session-authenticated, owner-filtered JSON and CSV endpoints.

Money is stored in PostgreSQL `NUMERIC(14,2)`, calculated with Python Decimal,
and returned as two-decimal strings. Entries are never deleted through the API.
Owner locking and the partial unique posting index prevent duplicate live source
postings. Customer totals are aggregated in one SQL query rather than per row.
The current implementation loads an owner's aggregate list before filtering and
pagination; very large registers may need database-side pagination later.

## Necessary adaptations

- Used Flask blueprints/services and the existing SQL migration runner instead
  of adding Django, DRF, ORM models, or Django migration commands.
- Retained Flask sessions, `X-CSRF-Token`, same-origin Next.js rewrites, and the
  existing permissions, security headers, and fee engine.
- New API paths accept both trailing-slash forms, avoiding cross-origin redirects
  after Next.js path normalization.
- New screens reuse the existing workspace and theme. Only Accounts navigation
  and Business details menu links were added to the shared workspace.
- Used client-side authenticated fetches; no new server-component API fetches
  require cookie forwarding.
- Reused the existing browser confirmation pattern, with an accessible native
  modal dialog for destructive office actions and mandatory void reasons.
- Added Vitest and its compatible Vite development dependency because there was
  no frontend test runner. Application runtime dependencies were not changed.
- Added the missing insert-ID property to the offline DB test double.
- Bellagio's two supplied-logo filenames were referenced by the skill, but the
  actual assets were not provided. No replacement logo or false branding artwork
  was invented. Existing app branding is retained; statements show saved business
  details as text. Adding the real header/print logo remains pending those assets.

## Files changed for this phase

- `.gitignore`: exclude disposable QA databases, profiles, and screenshots.
- `backend/__init__.py`: register the office blueprint.
- `backend/db.py`: increment the migration count to 5.
- `backend/office/__init__.py`
- `backend/office/routes.py`
- `backend/office/services.py`
- `backend/office/words.py`
- `migrations/005_office_accounts.sql`
- `tests/offline_db.py`
- `tests/test_office.py`
- `web/app/workspace.tsx`
- `web/app/office/api.ts`
- `web/app/office/api.test.ts`
- `web/app/office/components.tsx`
- `web/app/office/office.css`
- `web/app/office/print-sheet.tsx`
- `web/app/accounts/page.tsx`
- `web/app/accounts/[id]/page.tsx`
- `web/app/business/page.tsx`
- `web/app/(print)/print/layout.tsx`
- `web/app/(print)/print/accounts/[id]/statement/page.tsx`
- `web/package.json`, `web/package-lock.json`
- This report.

Pre-existing working-tree changes, including the login redesign, were preserved.

## Validation

- Original Next.js types, lint, and build passed before implementation.
- Initial full backend baseline: 228 passed, 5 skipped, one admin-history failure
  after the unusually long run expired its session. That test passed when rerun
  independently, and the final full suite passed.
- Final offline suite: **248 passed, 7 skipped**.
- Local PostgreSQL 18 accounts and migration suite: **26 passed**, including
  concurrent idempotent posting and private-table privilege checks.
- Frontend unit suite: **13 passed**; money/date/words formatting, CSRF/session
  client behavior, error mapping, and expired-session redirects.
- TypeScript and ESLint passed. Production Next.js build passed.
- New backend files and tests pass Ruff; changed tracked files pass whitespace checks.
- `npm audit`: zero reported vulnerabilities after choosing compatible patched
  development dependencies.
- Two isolated local users: created a customer using the form; recorded charges,
  payment, and a reasoned void using the forms; verified duplicate-warning
  navigation; checked the second user receives 404 and cannot list the first
  user's customer; saved business details; downloaded CSV with its UTF-8 BOM.
- Browser: 1440px desktop, 390px mobile without page-width overflow, and dark mode.
  The register itself scrolls horizontally on mobile. No browser JS exceptions.
- Generated statement PDF: **one A4 page**. Rendered with the built-in Windows PDF
  renderer and visually inspected. Voided rows are omitted; totals, date,
  business details, amount in words, note, and signature are present.
- Existing calculator reference and engine hash tests remain passing: **Rs 408,190**.

QA artifacts are local and ignored in `.office-qa/`, including screenshots,
`account-statement.pdf`, and `browser-check.json`. No real user accounts or
production records were created for testing.

## Review and activation

1. Supply/review the real Bellagio logo files if branded logos are required.
2. Back up the intended PostgreSQL database and verify the configured destination
   privately. Review `migrations/005_office_accounts.sql` in full. It adds three
   tables, indexes, constraints, and revokes public/Supabase API-role access.
   This SQL file is the Flask equivalent of Django's `sqlmigrate` review output.
3. Preview the existing runner (no connection or writes):

   ```powershell
   uv run flask --app run db-migrate
   ```

   Verified preview output includes `005_office_accounts.sql` and says:
   `No connection or writes made. Review SQL and use --confirm-write to apply.`

4. After review, the database operator applies the migration:

   ```powershell
   uv run flask --app run db-migrate --confirm-write
   ```

   This was **not run against production**. If a separate runtime database role
   is used, the operator must grant only the required office-table DML and
   sequence USAGE to that private backend role, never `anon` or `authenticated`.

5. Restart the backend. Keep existing private DATABASE_URL and session settings.
   There are no new required environment variables. The existing `FLASK_ORIGIN`
   must point to the backend for a separately hosted Next.js frontend; do not
   expose database settings in NEXT_PUBLIC variables.
6. Start/rebuild the frontend in `web/`: `npm ci`, `npm run test`,
   `npm run build`, then the project's normal start/deployment workflow.
   Review and deploy backend/frontend yourself; nothing was deployed here.

## Disposable local preview

The validation servers use `http://127.0.0.1:3001` (Next.js) and
`http://127.0.0.1:5001` (Flask), backed only by a disposable local PostgreSQL test
database on port 55439. They do not point at Supabase.

If those QA servers are still running, the test-only account `officeqa_a` with
password `LocalQA-only-2026!` can inspect `/accounts`; `officeqa_b` demonstrates
an independent owner. These credentials exist only in the disposable QA database.
Normal users should use the standard application after reviewed activation.

Phase 2 invoices and Phase 3 features were not implemented.
