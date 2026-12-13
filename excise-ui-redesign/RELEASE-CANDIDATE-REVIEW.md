# Executive Emerald release candidate review

**Decision for approval** — Prepare the internal release candidate. **Production remains NOT READY FOR PRODUCTION.** Local verification covers the frozen working tree. An immutable candidate revision and staging acceptance evidence are still required.

## Git and freeze evidence

| Item | Review result |
| --- | --- |
| Current branch and base | `main` at `f20f242` (Complete Module 1 authentication and OTP password recovery). Zero commits ahead or behind the locally known `origin/main`. |
| Pending changes before this review | 28 tracked paths reported modified and 445 untracked files. The normalized diff covers 27 tracked files, with 728 lines added and 424 removed. `pyproject.toml` has no normalized content diff. The index was empty. |
| Change scope | Backend changes cover office registration, estimate access, sign-in and session integration, and administration. The UI diff covers the Jinja workspace, administration, and approved authentication templates. The previously untracked Next.js application, scoped design assets, office migration, regression tests, and release documentation are required parts of the candidate. |
| Freeze | The 170-file runtime inventory matches the Phase 12 SHA-256 digest `78368c6467c207070620d7138ca582483bcead651f00c89a6bd6d7d73f0880a2`. All 72 authentication manifest entries match using the existing checker’s line-ending normalization. User Login, Admin Login, Create Account, authenticated workspaces, artwork and A4 templates remain frozen. |
| Local evidence | Phase 12 recorded 13 frontend tests, 248 offline backend passes with seven PostgreSQL skips, and 255 PostgreSQL passes. It also recorded successful lint, TypeScript, production build, authentication visual checks, financial and authorization checks, and A4 print checks. This review verified the inventory and ran `git diff --check`. Test suites were not rerun. [Final release report](FINAL-RELEASE-REPORT.md) |

## Proposed branch, version and commit

Use `release/1.2.0-rc.1` based on `f20f242` and identify the candidate as `v1.2.0-rc.1`. The repository has used `feature/` branches and has no local tags. A dedicated release branch keeps this review separate from `main`. The Python package currently declares `1.1.0`. A minor release candidate reflects the added modules, and the private Next.js package version is independent. Both package manifests are frozen for this review. Record the exact commit SHA after approval and use it to identify the staging build.

Proposed commit subject

```text
Prepare Executive Emerald v1.2.0-rc.1 release candidate
```

### Include in the proposed commit

| Paths | Contents |
| --- | --- |
| `.gitignore` | Ignore rules for the two local QA directories. |
| `backend/`, `frontend/templates/`, `public/static/` | Pending tracked edits and non-ignored implementation files, including the office package, Jinja layouts, protected authentication implementation, styles, scripts, and artwork. |
| `web/` | The 42 non-ignored Next.js files, including the pinned npm lockfile, routes, configuration, tests and visual-check script. |
| `migrations/005_office_accounts.sql`, `tests/` | Office migration and pending financial, authorization, offline and frontend API regression coverage. |
| `design-reference/` | All 18 files, including approved originals, locked baselines and the protection manifest. Keep the originals and verified captures in their separate existing locations. |
| `excise-ui-redesign/` | Canonical specifications, implementation and test reports, final release package, this review, and documented browser and PDF evidence. Keep evidence internal and outside deployment uploads. |

The candidate inherits root `vercel.json`, the Flask entry point, `.env.example`, dependency manifests and locks, migrations 001–004, and the existing operations documentation from the base commit. Review the staged file list against this scope before committing, especially the evidence directories. Confirm the repository’s visibility and permission to distribute original references and QA imagery before any push.

### Leave out of the candidate

- The pending root `README.md` replacement contains a Phase 1 implementation prompt and removes the repository introduction and setup links. Retain the base commit’s README in the candidate and preserve the user’s pending edit in the workspace.
- The root numbered Markdown drafts `00-MASTER-INSTRUCTIONS.md` through `10-RESPONSIVE-QA.md`, `PHASE1_ACCOUNTS.md`, and the standalone `excise-estimator (3).html` prototype. Use the canonical package under `excise-ui-redesign/`.
- The status-only `pyproject.toml` entry has no normalized content change to include.
- Local environment files, secret keys, virtual environments, `node_modules`, `.next`, `.vercel` links, local QA scratch directories, test databases, logs, and generated builds.

The tracked and non-ignored inventory surfaced `.env.example` as the environment template and no local environment override, database or log by filename. Ignore checks confirmed representative paths including `.env`, `.env.local`, `web/.env.local`, `instance/secret_key`, `.vercel/project.json`, and the application build, dependency and QA directories. A targeted scan of 243 non-media files found no recognized private-key markers or common provider token signatures. This scan covers those signatures only. Review repository history and media disclosure separately before external publication.

## Staging access and evidence required

All rows are pending. Provide endpoint and project identifiers, configuration names and access through the existing credential manager.

| Gate | Required access and configuration | Acceptance evidence |
| --- | --- | --- |
| Production-equivalent routing | HTTPS browser URL, Flask origin URL, Vercel team and both project IDs, staging environment names and root directories (`web` and repository root), deployment IDs and Git SHA. Confirm build-time `FLASK_ORIGIN` and browser-facing `PUBLIC_BASE_URL`. | Actual origin pairing and responses for health, Next.js and Jinja routes, fallback APIs, static resources, and authentication redirects. |
| HTTPS and security headers | Read access to staging domain, certificate and ingress configuration. Confirm `HTTPS=1`, the trusted proxy chain and edge policy for both routing layers. | TLS and redirect results, plus captured headers and cache behavior for sensitive responses, Next-owned shells and Flask fallbacks. |
| Sessions and access control | Isolated User, Admin and Super Admin fixtures with controlled ownership data. Confirm secret binding, cookie settings and current session lifetime policy. | Browser cookie attributes and logout/invalidation results, CSRF checks, owner and role boundaries, authentication rate limits and production-style errors. |
| Recovery email | Approved staging SMTP configuration, test mailbox access, staging test identity and allowed sender. Confirm recovery links resolve to the staging HTTPS URL. | Delivery and timestamp, successful password reset, expired-token rejection, and rejection on reuse. |
| Monitoring and alerting | Read access to dashboards, logs and alert routing, assigned on-call owner, agreed thresholds and permission to test delivery to a staging channel. | Coverage for availability, API errors, exceptions, latency, database connectivity, resource utilization and backup failures. Record a received and acknowledged staging alert. |
| Backup retention and recovery | Read access to staging PostgreSQL backup history and policy, retention and point-in-time recovery settings, an isolated restore target, and owner-approved numeric RTO and RPO. | Verified retention and restore points, a timed restore with integrity checks, and measured recovery time and data loss against the objectives. Preserve the existing isolated restore evidence. [Restore evidence](STAGING-VERIFICATION-REPORT.md) |

## Prerequisites and release blockers

1. Approve the commit scope and internal evidence distribution. Record the candidate SHA and confirm that the deployed pair can be traced to it.
2. Confirm both existing Vercel project roots, approved deployment workflow, operator access and previous compatible deployment IDs for rollback. Build with the pinned Python and npm dependencies using the documented environment contract. Confirm that the Flask upload excludes internal evidence and that required Jinja and static assets remain available. [Deployment runbook](DEPLOYMENT-RUNBOOK.md) · [Rollback runbook](ROLLBACK-RUNBOOK.md)
3. Configure isolated staging secrets, SMTP, and PostgreSQL with TLS and least-privilege roles. Establish the applied migration history and a recoverable snapshot. Apply migration 005 only through the authorized procedure and verify the result in staging. [Deployment runbook](DEPLOYMENT-RUNBOOK.md)
4. Complete the staging checklist on the exact candidate. Resolve or obtain documented acceptance for the locally observed Next-owned `/accounts` shared-cache shell and the statement shell’s missing Flask CSP and framing controls. Confirm that the full-history PDF time fits the hosting limit and agreed performance budget. [Staging acceptance checklist](STAGING-ACCEPTANCE-CHECKLIST.md) · [Known limitations](FINAL-KNOWN-LIMITATIONS.md)

The workspace was preserved. This review added only this document. No files were staged, and no branch, commit, tag, remote update, deployment or infrastructure change was made.
