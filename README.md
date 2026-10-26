# Excise Fee Estimator

Flask/Jinja vehicle fee calculator with private saved estimates, audit history and
Super Admin, Admin and User roles. Flask sessions, CSRF, Werkzeug hashes and session
invalidation are preserved. Supabase PostgreSQL is accessed server-side through psycopg.

See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for configuration, safe migrations/imports,
local tests, deployment and troubleshooting.

```powershell
uv sync
Copy-Item .env.example .env
# Configure DATABASE_URL and SECRET_KEY privately; review migrations first.
uv run flask --app run db-migrate
# Only after approval of writes to this destination:
uv run flask --app run db-migrate --confirm-write
uv run python run.py
```

Requires Python 3.12 (see .python-version). Open http://127.0.0.1:5000.
`app.py` remains the Vercel entrypoint, and static assets are in `public/static/`.
Application startup never creates or upgrades PostgreSQL tables.

There is no public /setup page. After explicit approval, an operator can create the
single protected Super Admin with `uv run flask --app run create-superadmin USERNAME`.
It prompts for the password. Never run this against production without approval.
Public signup is enabled by default (ALLOW_SIGNUP=1) and creates a normal User only, who chooses
a username and email and can immediately use the app or sign in using either identifier.
Signup does not send a confirmation email; one email can belong to only one account. Staff accounts made by
an admin or the terminal keep signing in with their username.

Sign-in pages: `/login` for User accounts only (email or username) and `/admin/login` for Admin and
Super Admin accounts only. `/forgot-password` emails a five-minute, six-digit reset OTP to email
accounts; it never resets the Super Admin. Previously issued reset links remain supported.
See [MODULE1_AUTH.md](MODULE1_AUTH.md) for migration 004, security behavior and browser checks.
Email needs the SMTP_* settings, MAIL_FROM and
(in production) PUBLIC_BASE_URL from .env.example. For local testing without a real mailbox,
run a mail catcher such as Mailpit (`docker run -p 1025:1025 -p 8025:8025 axllent/mailpit`),
set `SMTP_HOST=localhost SMTP_PORT=1025 SMTP_SECURITY=none`, and open http://localhost:8025.
Admins manage normal users; only the Super Admin may manage admins, review all activity
and view other users' estimates read-only. Everyone can manage their own estimates.

Authorized terminal recovery: `uv run flask --app run set-password USERNAME`.
Never delete/reset databases for password recovery. Private instance/users.db and
secret_key are preserved. Existing SQLite imports preserve hashes, IDs and ownership.

```powershell
uv run pytest
# Optional: local disposable TEST_DATABASE_URL ending _test, never production:
uv run pytest --postgres
```

Default tests are offline and use temporary SQLite doubles. They do not verify actual
PostgreSQL SQL. Live migration/import checks are skipped until --postgres is configured.
The calculator's original fee engine and reference result 408190 are preserved.
