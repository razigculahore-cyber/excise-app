# Authentication database failure diagnosis — 27 October 2026

## Status

The root cause is confirmed: the configured Supabase PostgreSQL database has migrations
001 and 002, but migrations 003 and 004 have not been applied. Connectivity succeeds.
The configured local application's authentication workflow remains blocked until the
database owner approves and applies these pending migrations. This is not resolved yet.

No Supabase migration, user/password update, reset, deletion, commit, push or deployment
was performed. Remote checks used explicit PostgreSQL READ ONLY transactions. No user
records or environment secrets were printed. A separate local disposable database was
used for all writes and successful login/registration validation.

## Exact errors and trace locations

Both failures were reproduced through Flask `POST /login?next=/` with nonexistent test
identifiers and a read-only Supabase connection:

| Input path | Exception | SQLSTATE | PostgreSQL message |
| --- | --- | --- | --- |
| Email sign-in | `psycopg.errors.UndefinedColumn` | `42703` | `column "email" does not exist` |
| Username sign-in | `psycopg.errors.UndefinedTable` | `42P01` | `relation "rate_events" does not exist` |

Relevant email traceback frames at diagnosis time:

```text
backend/routes/auth.py:88 login
backend/routes/auth.py:44 _check_credentials
backend/services/users.py:59 get_by_login
backend/services/users.py:54 get_by_email
backend/db.py:131 PostgresConnection.execute
psycopg/connection.py:304 execute
```

The username path reaches `backend/routes/auth.py:46 _check_credentials`, then
`backend/services/ratelimit.py:19 allow`, then the same database adapter. The error occurs
before credentials can be authenticated. Invalid database credentials are not the cause.

## Verified schema and permission checks

- Direct psycopg and the application's PostgreSQL connection adapter both succeed.
- Supabase server version: 17.11. Effective schema: `public`; search path includes
  `public` and `extensions`.
- `001_initial.sql` and `002_roles_and_existing_postgres.sql` are recorded in
  `public.excise_schema_migrations`; both stored checksums match the local files.
- `003_email_accounts.sql` and `004_password_reset_otp.sql` are absent from the ledger.
- Missing columns: `public.users.email`, `public.users.email_verified_at`.
- Missing tables: `public.auth_tokens`, `public.rate_events`,
  `public.password_reset_challenges`.
- Existing role/session fields are present. `users.is_active` is boolean; estimates
  use JSONB inputs/breakdowns and numeric totals, consistent with migration 002.
- The connected role has SELECT/INSERT/UPDATE/DELETE privileges on the existing
  application tables, schema USAGE/CREATE, users-owner membership, and USAGE on
  `users_id_seq`. Missing schema objects, rather than those existing-object privileges,
  explain the observed failures.

## Proposed database fix — approval required

Apply the already-prepared, unchanged numbered migrations through the existing migration
runner. Do not create a duplicate repair migration or rewrite recorded migrations.

1. `migrations/003_email_accounts.sql`: adds nullable email/verification columns, a unique
   email index, auth tokens and rate-limit storage. Existing accounts retain their names,
   password hashes, roles and ownership. No email backfill or credential change is needed.
2. `migrations/004_password_reset_otp.sql`: adds OTP challenge storage required by reset
   operations and password-change revocation.

The migration runner checks checksums, serializes execution using an advisory lock and
applies the pending changes in one transaction. It does not run during application startup.
The new private tables revoke PUBLIC/anon/authenticated access. An independent runtime
role needs DML permissions on them and sequence USAGE on `auth_tokens_id_seq`.

After approval, confirm the configured migration destination is the same intended Supabase
project as the runtime connection, review the backup, then use:

At diagnosis time, no separate `DATABASE_URL_UNPOOLED` is configured, so the existing
runner would use the runtime `DATABASE_URL` destination.

```powershell
uv run flask --app run db-migrate --confirm-write
```

This is a proposed write command, not a command executed during diagnosis. Then verify
login through the actual local Flask application connected to Supabase before declaring
the issue resolved. A GET of the login page or `/api/health` alone is insufficient.

## Application diagnostic correction

`backend/__init__.py` previously converted all psycopg errors into a generic "Database
unavailable" response without retaining useful diagnostic logging. It now:

- Identifies missing-table/column failures as "Database setup required" (HTTP 503).
- Logs exception class, SQLSTATE and traceback frame locations only.
- Excludes exception messages, SQL text, parameters, credentials, URLs and traceback locals.
- Keeps permission and connection failures distinct from missing-schema errors in logs.

This diagnostic improvement does not repair the Supabase schema or bypass authorization.

## Validation performed

- Error/adapter/production regression suite: **36 passed, 3 PostgreSQL-only tests skipped**.
- New database-error tests passed targeted lint checks.
- Actual migrations were exercised on a brand-new disposable local PostgreSQL **17.9**
  cluster, isolated from existing PostgreSQL services and Supabase, using SCRAM authentication
  and loopback-only listening. This is the same major version, not the exact Supabase patch.
- Baseline 001/002 reproduced login HTTP 503. Applying unchanged 003/004 preserved the
  existing test user's fields/hash and saved estimate, then allowed login (302) and
  authenticated calculator access (200).
- Registration with mocked email rejected unverified login (403), redirected verification
  to `/login`, and accepted verified email/password login (302).
- Fresh installation and repeated migration runs both passed. No real emails were sent.
- The disposable cluster was stopped and cleaned up. Existing database services were untouched.
- The configured Supabase-backed local login is **not yet verified successful**; that
  verification depends on approval and application of the pending migrations.
