# Staging acceptance checklist

Status for Phase 12 is **pending**. No staging URL, approved access reference, test mailbox, observability console or staging backup evidence was available. The local results are recorded in the [release report](FINAL-RELEASE-REPORT.md).

For each completed item, record the date and time, target URL and release SHA, verifier, and a redacted evidence reference. Use isolated staging identities and data.

## Deployment and security

- [ ] Record the frontend and Flask deployment IDs, their root directories, build-time FLASK_ORIGIN, public origin and migration versions. Verify health from the browser-facing origin and from the authorized backend monitoring path.
- [ ] Verify the public TLS certificate, HTTP-to-HTTPS redirects, HSTS and cookie attributes. Review CSP, clickjacking protection, MIME-sniffing protection, referrer policy, and caching on Next-owned routes and Flask fallbacks.
- [ ] Verify trusted forwarding headers, security logging redaction, account and IP throttles within agreed test limits, and sanitized production error responses. Use fixture requests and coordinate any rate-limit exercise.
- [ ] Exercise same-origin APIs and static files across login, registration, recovery, calculator, accounts, ledger, statements, estimates and admin routes. Verify correct content types, JavaScript execution and session cookies through the public origin.
- [ ] Verify signed-out API denial, invalid CSRF rejection, ordinary-user admin denial, Admin/Super Admin separation, customer and estimate ownership, and logout/password-reset session invalidation.

## Recovery and documents

- [ ] Deliver a recovery email to the authorized test mailbox. Verify successful reset, expiry, single-use enforcement, invalid-code responses and equivalent public responses for eligible and unknown accounts. Record results without storing codes, tokens or credentials.
- [ ] Verify the PKR 408,190 estimate and its one-page A4 PDF. Print the 75-entry statement and 50-item invoice, then confirm exact sequence and totals. Review the mobile invoice at 360, 390 and 430 px.
- [ ] Accept a documented large-document performance budget. Recheck a 10,000-entry statement under the deployed routing and representative operator hardware.

## Observability and recovery

- [ ] Confirm monitors and escalation owners for app availability, API/5xx errors, database connectivity, exceptions, response latency, resource utilization and backup failures. Exercise alert delivery with an authorized synthetic event.
- [ ] Confirm backup schedule, retention, encryption, WAL/PITR availability where applicable, access controls and the agreed recovery point and recovery time objectives.
- [ ] Restore an authorized staging backup into a separate isolated target and verify migrations, runtime grants, health, sample records and financial integrity. Retain the [local restore evidence](STAGING-VERIFICATION-REPORT.md) separately.
- [ ] Record rollback deployment IDs, database compatibility and the release owner’s sign-off. See the [rollback runbook](ROLLBACK-RUNBOOK.md).
