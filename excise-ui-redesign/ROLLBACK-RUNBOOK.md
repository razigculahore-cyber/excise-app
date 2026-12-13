# Rollback runbook

## Prepare

Record the release Git SHA, frontend and backend deployment IDs, each baked-in Flask origin, database migration state, backup reference, and the operator responsible for the decision. Capture redacted smoke results and before-cutover health signals. Keep the previous frontend/backend pair available and confirm that it supports the schema the release will leave behind.

## Application rollback

Use the previous compatible deployment pair when release health, authorization, financial output or recovery degrades. Suspend promotion and record the initiating signals. For an authorized Vercel rollback, verify both links and coordinate order to avoid a window with incompatible routes. The checkout and deployment variables are those recorded for the release.

~~~powershell
vercel rollback $PreviousNextDeployment --cwd $NextCheckout --scope $Team
vercel rollback $PreviousFlaskDeployment --cwd $FlaskCheckout --scope $Team
vercel rollback status --cwd $NextCheckout --scope $Team
vercel rollback status --cwd $FlaskCheckout --scope $Team
~~~

The order shown applies only where the older frontend can safely pair with the currently active backend. If either version embeds a deployment-specific Flask origin, validate the actual pair before moving traffic. Check platform plan constraints and retain a supported rollback target. [Vercel rollback](https://vercel.com/docs/cli/rollback)

## Database and integrity

The app rollback changes deployments and leaves PostgreSQL intact. This repository has additive forward migrations and no automatic down command. If schema compatibility prevents app rollback, coordinate a reviewed forward repair or recovery cutover with the database owner. Keep the active database and post-release writes available for reconciliation.

Restore a selected snapshot or provider recovery point into a fresh authorized isolated database. Confirm migration checksums, runtime grants, customer and entry counts, running totals and health before considering any separately approved data-plane cutover. Preserve the [Phase 11 isolated drill](STAGING-VERIFICATION-REPORT.md) as a reference. Never restore over a production database.

## Confirm recovery

Use the public frontend URL to verify health, assets, ordinary and admin authentication, role and ownership denial, the PKR 408,190 estimate and sample A4 output. Review error rate, response latency and logs with secrets and customer data redacted. Record activation time, observed recovery point, known current limitations, and the owner of follow-up work.
