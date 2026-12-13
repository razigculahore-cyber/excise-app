# Deployment runbook

Phase 12 release verification used local fixtures. These operator commands apply after the release owner approves the target and execution. The current decision is recorded in the [release report](FINAL-RELEASE-REPORT.md).

## Architecture and prerequisites

The repository root contains the Flask Vercel entry point, Python dependencies, Jinja templates and public static assets. The Next.js application is under web/. Its production build embeds the Flask origin in the fallback route. Deploying the Flask root alone leaves out the Next.js customer and statement workspaces. Confirm the existing frontend and backend projects, their root directories, approved deployment workflow, and host-to-host access before using the examples below. The repository has no checked-in Docker or CI/CD pipeline.

- Review and commit the intended candidate before release. Inspect tracked and untracked files, exclude local environments, test databases, QA artifacts from upload and credentials, and retain the previous deployment IDs and Git SHA.
- Use Python 3.12 with uv.lock and requirements.txt, and the approved Node version with web/package-lock.json. Local release checks use the pinned npm lock.
- Confirm how the frontend reaches the Flask origin. The fallback covers APIs, Jinja admin and recovery routes, and Flask static assets outside Next-owned routes. On the Flask deployment, Vercel serves public/static through its public-file delivery. Verify content types, CSP compatibility, font and SVG delivery, and same-origin Set-Cookie handling through the browser-facing host. [Vercel Flask deployment](https://vercel.com/docs/frameworks/backend/flask)
- Store release secrets in the approved target's secret manager. Avoid exposing secret values in shell history, build logs, tickets or screenshots.

## Environment contract

| Scope | Settings and purpose |
| --- | --- |
| Flask | APP_ENV=production, HTTPS=1, SECRET_KEY of at least 32 characters, and PUBLIC_BASE_URL set to the browser-facing HTTPS origin for recovery links |
| PostgreSQL | DATABASE_URL for the runtime connection. DATABASE_URL_UNPOOLED for controlled direct migrations when configured. Set explicit TLS policy, verify certificate support and runtime least-privilege grants. |
| Proxy | Set TRUST_PROXY only after verifying the exact trusted ingress chain. Confirm client IP, protocol and host handling through both projects. |
| Recovery | SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD, SMTP_SECURITY and MAIL_FROM. Use the provider-approved encrypted transport and a staging-only recipient for tests. |
| Product policy | ALLOW_SIGNUP, REQUIRE_EMAIL_VERIFICATION and APP_TIMEZONE. Confirm values with the release owner. |
| Next.js | FLASK_ORIGIN must be set to the corresponding reachable Flask origin before the build. Rebuild when the backend origin changes. |
| Test runner only | TEST_DATABASE_URL is a disposable localhost PostgreSQL database whose name ends in _test. Keep it out of production settings. |

## Build and migration

From a reviewed source checkout, install pinned dependencies and build the frontend after the release tooling has injected FLASK_ORIGIN for the intended environment.

~~~powershell
uv sync --locked --no-dev
Push-Location web
npm ci
npm run build
Pop-Location
~~~

Review the migration files and the destination's applied history. This CLI preview lists the shipped migration files and makes no database connection.

~~~powershell
uv run --no-sync flask --app app db-migrate
~~~

After verifying the authorized destination, taking a recoverable snapshot and obtaining explicit schema-write approval, the operator runs the additive migration command with the correct direct URL supplied by the secret manager.

~~~powershell
uv run --no-sync flask --app app db-migrate --confirm-write
~~~

The migration runner records checksums and rolls back a failed transaction. The runtime does not apply migrations at startup. Perform the staging exercise before any production migration. The application import path requires a database configuration even for CLI discovery.

## Deployment commands for an approved Vercel topology

For a repository-root Flask project and a Next.js project whose configured Root Directory is web, use separate clean copies of the same committed revision, with the entire repository present in each copy. In the commands below, the named PowerShell variables are operator-supplied checkout paths, existing project identifiers and team scope. Confirm project name, environment and root on each link before continuing. Use only a preexisting authorized staging target with isolated database and mail configuration. Where the approved topology uses Preview as staging, omit the environment flag only after confirming Preview has the isolated configuration.

~~~powershell
vercel link --cwd $FlaskCheckout --scope $Team --project $FlaskProject
vercel link --cwd $NextCheckout --scope $Team --project $NextProject
vercel deploy --cwd $FlaskCheckout --scope $Team --environment=staging
# Verify the Flask deployment and configure the authorized Next.js staging FLASK_ORIGIN before building.
vercel deploy --cwd $NextCheckout --scope $Team --environment=staging
~~~

After staging sign-off and separate production release approval, create production builds without immediately assigning production domains. Capture both resulting deployment URLs and verify the production candidate origin pairing and rollout order. Candidate builds use production configuration and require separate care around identities and data. Use authorized smoke accounts and minimum necessary reads.

~~~powershell
vercel deploy --cwd $FlaskCheckout --scope $Team --prod --skip-domain
# Verify the private candidate and review how the Next.js build will address it.
vercel deploy --cwd $NextCheckout --scope $Team --prod --skip-domain
vercel promote $ApprovedFlaskDeployment --cwd $FlaskCheckout --scope $Team
vercel promote $ApprovedNextDeployment --cwd $NextCheckout --scope $Team
~~~

Run the [staging acceptance checklist](STAGING-ACCEPTANCE-CHECKLIST.md) before promotion and rerun the safe smoke checks after promotion. Prioritize health, sign-in, CSRF, roles, owner-scoped data, static assets, PDF, recovery and monitoring. If the frontend is built against a stable Flask alias, confirm it will resolve to a compatible version both before and after cutover. [Project linking](https://vercel.com/docs/cli/link) · [Staging environments](https://vercel.com/docs/cli/target) · [Deployment and promotion](https://vercel.com/docs/cli/deploying-from-cli)
