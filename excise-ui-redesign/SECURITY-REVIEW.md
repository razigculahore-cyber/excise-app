# Security review

Phase 10 used localhost, synthetic accounts and disposable databases. The review covered authentication, session and CSRF controls, the role hierarchy, estimate and customer ownership, locked source hashes, gateway headers, and dependency advisories. Runtime secrets and credentials were excluded from artifacts.

| Finding | Severity | Evidence and recommended remediation |
| --- | --- | --- |
| Next.js and Flask serve different browser security headers | Medium, hardening | Locally, Flask responses carry CSP, frame denial, content-type protection and no-store. The Next.js headers configuration covers five paths. The account directory returned a publicly cacheable HTML shell, and the customer profile and print routes lacked Flask’s CSP and frame headers. Session and customer JSON remain authenticated and no-store. Before launch, align response policies at the production edge and test a Next-compatible CSP in report-only mode first. |
| Draft invoices persist in browser storage | Medium on shared devices | The invoice editor stores drafts under an admin-specific localStorage key. Customer identifiers and free text can persist on the workstation after logout. Document approved workstation use and retention, and review an authorized draft-clearing or storage change. |
| Database TLS identity verification must be confirmed | Medium, deployment-dependent | The connector accepts require, verify-ca and verify-full and defaults to require. Confirm supported verify-full settings and certificate trust for deployed direct and pooled hosts. |
| Live proxy and backup controls lack exercise in this review | Operational | Local fixtures do not establish that the production reverse proxy strips untrusted forwarding headers or that recovery meets a restore objective. Verify trusted-hop behavior and perform a documented restore drill in staging. |

The source enforces production Secure and HttpOnly cookies, SameSite=Lax, a production secret-length check, session version invalidation, API versus HTML authorization, and CSRF validation for state-changing requests. The automated suites cover denial and ownership across regular, Admin and Super Admin roles. No application security behavior was changed during this phase.

The npm registry and Python advisory scans returned zero known advisories for the examined locks. Their coverage excludes the deployed host, proxy and system packages.
