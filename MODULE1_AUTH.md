# Module 1: authentication and user experience

This module extends the existing Flask/Jinja application. The calculator, fee engine,
dashboard layouts, account records, and role permission matrix are preserved.
No new dependencies are required.

## Files touched in this module

Added:

- `backend/services/otp.py`
- `migrations/004_password_reset_otp.sql`
- `frontend/templates/auth/_session_notice.html`, `frontend/templates/auth/verify_otp.html`
- `frontend/templates/email/otp.html`, `frontend/templates/email/otp.txt`
- `public/static/css/auth.css`, `public/static/js/auth.js`
- `tests/test_otp_reset.py`, `MODULE1_AUTH.md`

Updated in place, preserving pre-existing pending work:

- `backend/config.py`, `backend/db.py`, `backend/security.py`, `backend/routes/auth.py`
- `backend/services/users.py`, `backend/services/tokens.py`, `backend/services/ratelimit.py`,
  `backend/services/mail.py`
- `frontend/templates/base.html`, `frontend/templates/partials/password.html`
- `frontend/templates/auth/base.html`, `login.html`, `admin_login.html`, `signup.html`,
  `email_request.html`, `reset_password.html`, `account.html`
- `tests/conftest.py`, `tests/offline_db.py`, `tests/test_auth.py`, `tests/test_db.py`,
  `tests/test_database.py`, `tests/test_roles.py`, `tests/test_sessions.py`,
  `tests/test_email_accounts.py`
- `README.md`, `SUPABASE_SETUP.md`

## Routes and behavior

| Route | Behavior |
| --- | --- |
| `GET/POST /signup` | Username, unique email, password, confirmation, optional full name, terms. Creates and signs in Users without sending email. |
| `GET /verify-email/<token>` | Legacy single-use verification links remain compatible. Signup no longer requires or sends them. |
| `GET/POST /login` | User accounts only; accepts username or email. Successful login opens the existing calculator workspace. |
| `GET/POST /admin/login` | Admin and Super Admin only; successful login opens the existing administration area. |
| `POST /logout` | Clears the current session; `?portal=admin` returns to Admin Login. |
| `GET/POST /forgot-password` | Requests a six-digit email OTP with a generic response. |
| `GET/POST /forgot-password/verify` | Verifies the code in the browser that requested it. |
| `POST /forgot-password/resend` | Requests a replacement after the server-enforced cooldown. |
| `GET/POST /reset-password` | Requires a valid reset authorization; atomically changes the password. |
| `GET /reset-password/<token>` | Compatibility entrypoint for already-issued reset links. |

An authenticated account opening the other role's login page sees an explicit sign-out
notice rather than another account's form. Switching portals never changes its role.
Navigation uses Flask URLs and works without JavaScript. JavaScript adds password
confirmation validation, busy states, and countdown presentation only.

## Reset security

- OTP lifetime: 300 seconds; exactly six ASCII digits, including leading zeros.
- OTP attempt budget: five attempts per challenge, with an additional IP limit.
- Resend cooldown: 60 seconds; email/IP sliding-window limits also apply.
- OTPs are hashed with HMAC-SHA256 using the application's secret and an opaque challenge
  handle. A database-only attacker cannot enumerate the six-digit space without the key.
- Only the OTP email contains the plaintext code. It is absent from sessions, URLs,
  responses, logs and local/session storage. The entered form value is never re-rendered.
- Unknown, disabled, and Super Admin addresses receive no reset email. Unknown requests
  receive dummy challenges and the same response and navigation as eligible accounts.
- SMTP is synchronous; generic responses do not guarantee identical timing for known
  and unknown accounts. Monitor abuse and use the existing request limits.
- A correct OTP is consumed and exchanged for a random, five-minute authorization whose
  hash is stored in the existing `auth_tokens` table. Its opaque bearer value travels in
  the signed HttpOnly Flask session. No password changes at the OTP verification step.
- Password update, authorization consumption, session-version increment, reset-token/OTP
  revocation and reset audit logging share one transaction. Account locks serialize reset
  operations in PostgreSQL. Rate limits use transaction advisory locks across instances.
- All password changes, including admin/terminal changes, revoke outstanding reset links
  and challenges. Super Admin email-reset protection remains in place.
- New passwords use the existing stronger policy: 10–128 characters, letters and numbers,
  confirmation, and common-password rejection. Existing passwords still authenticate.

## Migration: apply separately, never on application startup

`migrations/004_password_reset_otp.sql` creates `password_reset_challenges` and indexes.
It does not update, delete or backfill any existing user data. Existing migration files
are unchanged. It revokes PUBLIC, anon and authenticated access to the new private table.
An independent least-privilege runtime role needs SELECT, INSERT, UPDATE and DELETE on
`password_reset_challenges`, in addition to its existing privileges.

Review migration 004 and rehearse it on a disposable PostgreSQL database first. Once
the destination and backup are approved, apply pending migrations **before** starting
the updated application:

```powershell
uv run flask --app run db-migrate
# Preview only above. The following command writes to the configured destination:
uv run flask --app run db-migrate --confirm-write
```

Do not deploy code without migration 004. New reset operations and password changes need
its table. No live migration, production email, or real-account change was performed
during implementation.

## Configuration

- Public User signup is enabled by default (`ALLOW_SIGNUP=1`); no administrator approval is required.
  An operator can explicitly set `ALLOW_SIGNUP=0` to disable public registration.
- `REQUIRE_EMAIL_VERIFICATION=0` is the default. Signup sends no confirmation email and signs
  the User in immediately. Existing unconfirmed accounts can log in. Legacy resend/check-email
  pages redirect to Login without sending mail under this policy.
- One normalized, case-insensitive email address can belong to only one account. The existing
  `users_email_ci` database unique index also protects concurrent signup attempts.
- Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURITY`, `SMTP_USERNAME`, `SMTP_PASSWORD`,
  and `MAIL_FROM` privately using the existing `.env.example` or hosting dashboard.
- Use SMTP `starttls` (usually 587) or `ssl` (usually 465) in production.
- Set `PUBLIC_BASE_URL` to the HTTPS origin of the application, without a path.
- Production requires a stable random `SECRET_KEY` of at least 32 characters and HTTPS.
- A local mail catcher can use `SMTP_SECURITY=none` only in development.
- Never put SMTP credentials or OTPs into JavaScript or template context outside the email.

## Automated validation

Final offline run (27 October 2026): **204 passed, 5 skipped**. All skips require an
isolated PostgreSQL instance. The first implementation run exposed three old test
passwords below the now-consistent minimum; their fixtures were updated and all three
regressions passed before the final complete run. There are no remaining test failures.
Targeted lint checks passed for the authentication routes, mail/token/rate-limit/OTP
services and new OTP tests. Repository-wide pre-existing lint debt remains outside this module.
JavaScript syntax and HTTP checks of the four public auth pages and both new assets passed.

```powershell
uv run pytest
# Optional only against an isolated local database with a name ending _test:
uv run pytest --postgres
```

Default tests use temporary offline SQLite doubles and mocked SMTP. They cover registration,
verification, duplicate identities, explicit login portals, legacy links, code expiry,
attempt limits, resends, replay, browser binding, reset authorization expiry, rollback,
session invalidation, revoked links, disabled accounts, CSRF and login rate limits.
Offline doubles cannot prove PostgreSQL DDL, locking or concurrency behavior.

## Browser review checklist

Browser automation was unavailable in the implementation session. These checks remain
manual; HTTP responses and server-rendered form content were checked automatically.
Use a disposable staging database and mail catcher, never real user accounts:

1. At desktop, tablet and mobile widths, inspect `/login`, `/admin/login`, `/signup`,
   `/forgot-password`, the OTP page and the new-password page. Check scrolling and keyboard focus.
2. Use Admin Login and User Login links, refresh, and browser Back/Forward. Verify only the
   correct form appears and loading buttons recover after returning to a page.
3. Register a User without SMTP configured; confirm immediate access and no outgoing email.
   Log out and sign in using username or email. Reject a second account with the same email.
4. Request an OTP, paste all six digits, observe the countdown and resend cooldown, and
   verify the newest code. Check invalid, expired and reused codes and password mismatch.
5. Reset the password, sign in with the new one, reject the old one, and confirm another
   device is signed out. Confirm an old reset link no longer works.
6. With disposable staff fixtures, verify both login portals reject the wrong role and an
   existing session requires explicit logout before switching to an incompatible portal.
