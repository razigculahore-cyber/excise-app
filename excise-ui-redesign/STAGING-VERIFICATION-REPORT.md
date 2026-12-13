# Phase 11 staging verification

**Staging verification is pending.** This review had no authorized staging URL or test mailbox access reference. The checks below identify the local evidence and the staging evidence required for sign-off.

| Area | Verified locally | Still required in staging |
| --- | --- | --- |
| HTTPS and browser headers | A production-mode Flask test client confirmed the Secure, HttpOnly, SameSite=Lax and Host-prefixed session cookie, HSTS, CSP frame policy, DENY, nosniff and same-origin referrer policy. The app configuration rejects disabled HTTPS in production. | Live HTTPS redirects, certificate chain, final proxy security headers and cache policy across Flask and Next.js routes. |
| Authorization, sessions and CSRF | The disposable test client rejected a POST without CSRF. Offline and PostgreSQL suites exercise authorization, session invalidation, rate limiting, ownership and error handling. | Validate the public edge topology and trusted forwarding controls. Confirm production error reporting and secret reference policies. |
| Recovery | Repository tests use a captured outbox and exercise expiration, single use, invalid or malformed codes, reset validation, enumeration controls and account protections. | Deliver a real recovery email to a staging mailbox and verify link routing and expiry end to end. |
| Dependency advisories | npm and pinned Python advisory checks returned zero known advisories for the examined locks. | Record the exact deployed build and runtime inventory. |
| Monitoring | GET /api/health queried the restored database and returned success. Local Flask request logging was visible. | Confirm alerts and ownership for availability, API errors, database health, failed authentication, exceptions, latency, resources and backup failures. Test alert delivery. |
| Backup and restore | The isolated drill restored the synthetic PostgreSQL database and verified schema history, customer records, ledger entries, balances and app connectivity. | Verify scheduled backup retention and restore capability, production RPO/RTO objectives, and any provider-specific failover runbook. |

## Isolated PostgreSQL drill

PostgreSQL 18.6 on localhost. The source was a named disposable benchmark database. A custom-format pg_dump completed in 902 ms and produced a 165,528-byte archive. pg_restore into a separate, freshly created database completed in 621 ms. The schema migration history and canonical record digests matched across five migrations, four customers and 16,100 ledger entries. The app health probe passed, and all four customers had matching transaction counts and final running balances.

The measured restore time covers the local database restore command on the small synthetic dataset. The backup reproduced the state at its snapshot. Scheduled recovery-point coverage, retained WAL and production-scale recovery time were outside this drill.

## Monitoring recommendation

Use the existing health endpoint in the authorized monitoring system. Add alert owners and thresholds for failed checks, 5xx rate, latency percentiles, database connectivity, authentication failure trends, CPU and memory pressure, and missed or failed backups. Verify redaction and alert routing with synthetic events in staging. No services were provisioned and no infrastructure was changed.
