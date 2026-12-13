# Final release report

**Release decision: NOT READY FOR PRODUCTION.**

Phase 12 prepared the release package and verified the frozen build locally using synthetic data. The prior isolated PostgreSQL restore remains valid. An authorized staging deployment, release revision and acceptance evidence are still required.

## Candidate and design freeze

The starting Git HEAD was f20f242. The workspace contained 28 tracked modifications and 67 untracked path groups, including the earlier implementation and documentation. The verification applies to the local working tree. A release owner must review and identify an immutable candidate revision before staging acceptance.

A SHA-256 inventory over 170 tracked and non-ignored runtime, deployment, migration and dependency files matched before and after local verification. Its aggregate digest is recorded for this exact checkout and line-ending configuration.

~~~text
78368c6467c207070620d7138ca582483bcead651f00c89a6bd6d7d73f0880a2
~~~

The inventory was calculated by sorting unique paths from git ls-files for backend, frontend, public, web, migrations, app.py, run.py, vercel.json, pyproject.toml, requirements.txt, requirements.lock and uv.lock. For each path, the aggregate includes its path, a NUL, its SHA-256 hex digest, and a newline. Existing protected authentication files and references also passed their dedicated manifest and Chromium baseline checks. Only the five Phase 12 documents were added.

## Verified locally

| Gate | Evidence |
| --- | --- |
| Frontend suite and build | 13 tests passed. ESLint, standalone TypeScript and Next.js production build passed. A separate clean source copy passed npm ci and built with FLASK_ORIGIN pointing to a disposable Flask fixture. |
| Offline backend | 248 passed. Seven PostgreSQL-specific cases skipped offline. |
| Complete PostgreSQL backend | 255 passed, including all seven offline skips. |
| Python dependency lock | uv lock --check --offline passed. npm audit and pinned Python advisory checks returned zero known advisories for the packages examined. |
| Routing and static delivery | The production Next.js build used its actual fallback to reach Flask. GET /api/health returned 200, signed-out /api/session returned 401, and /admin/users redirected to login. Signup, recovery request, and calculator CSS returned 200 with expected content types. |
| Authentication and finance | User Login, Admin Login and Create Account matched the protected screenshots. All 16 historical calculator fixtures matched. The local browser verified charges, partial and full payments, overpayment, advances, voids, pagination, duplicate-submit prevention and owner isolation. |
| Print | The PKR 408,190 reference produced one A4 portrait page. The extended calculator fixture retained all 50 continuation rows. The 75-entry statement printed over five A4 pages and the 50-item invoice over three. The ordered references appeared once each. The tested high-value invoice remained readable at 360, 390 and 430 px. |
| Database restore evidence | The Phase 11 drill restored five migration records, four customers and 16,100 entries. Phase 12 rechecked application health and all four ending balances against the existing isolated restored database. See [restore evidence](STAGING-VERIFICATION-REPORT.md). |

## Release gates still open

- No authorized staging URL, deployment projects, test mailbox, monitoring console or staging backup access was available. Live HTTPS, cookies, edge headers, CSRF and authorization, rate limiting, error handling, secret policies, end-to-end recovery email delivery, alerts and backup retention remain unverified.
- Locally, Flask fallbacks returned CSP, frame denial, nosniff, same-origin referrer policy and no-store. The Next-owned /accounts response returned a shared-cache directive for its public HTML shell. The statement shell returned no-store and lacked the Flask CSP/frame controls. Protected API data is authenticated and no-store. Verify deployed edge policy before release.
- The repository has no checked-in Docker or CI/CD definition. Confirm the linked Flask and Next.js projects, deployment pairing, promotion/rollback access and monitoring ownership. The checked-in Vercel configuration covers the Flask entry point.
- Confirm the performance budget for full-history PDFs. Phase 11 measured 24–27 seconds for 10,000 transactions locally.

## Release package

- [Deployment runbook](DEPLOYMENT-RUNBOOK.md)
- [Rollback runbook](ROLLBACK-RUNBOOK.md)
- [Staging acceptance checklist](STAGING-ACCEPTANCE-CHECKLIST.md)
- [Final known limitations](FINAL-KNOWN-LIMITATIONS.md)

No deployment, live infrastructure change, baseline update or production data write occurred.
