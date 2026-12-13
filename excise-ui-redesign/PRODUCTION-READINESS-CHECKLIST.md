# Production readiness checklist

**Release status: local verification only. Production sign-off remains open.**

## Verified locally

- Production Next.js build and Flask fixture application start.
- Flask has a database-backed GET /api/health probe.
- Repository ignore rules cover the local environment file and instance secret file.
- The PostgreSQL migration runner enforces migration checksums and approval of writes. The application keeps schema changes separate from application startup.
- Server-side roles, CSRF, session invalidation, and owner scoping have automated regression coverage.
- Deployment configuration includes a Vercel Python function and Next.js uses FLASK_ORIGIN for fallback routing.

## Required before release

- Confirm which frontend build serves production, the trusted proxy topology, and the same-origin API, static, signup and recovery routing. Exercise each path in staging.
- Confirm edge response headers and caching behavior for authenticated routes. Review the documented invoice draft retention.
- Verify HTTPS, production environment mode, managed secrets, database connection scope and TLS verification. Review production signup and email verification policy without handling real credentials in QA.
- Test recovery email end to end with an isolated staging mailbox and confirm canonical public URLs.
- Verify runtime database grants, apply reviewed migrations in staging, and exercise rollback and restore procedures with a documented recovery objective.
- Confirm alerting for the health probe, application errors and database failures. Verify redaction and log retention with the production operator.
- Review dependency findings and accessibility limitations. Resolve the calculator print size and blank page if A4 is a release requirement, and set an acceptable limit for full-history PDF generation.

No production deploy, configuration write, or live-data change was made.
