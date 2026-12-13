# Final known limitations

- The release workspace has existing tracked modifications and untracked implementation files. The verified local tree still needs a reviewed candidate commit and the same gates on that immutable revision.
- Staging edge security, HTTPS, live recovery mail, monitoring and backup retention are unverified. The isolated PostgreSQL restore in [Phase 11](STAGING-VERIFICATION-REPORT.md) validates a synthetic snapshot and does not establish production recovery objectives.
- No checked-in Dockerfile, Compose stack or CI/CD workflows define release orchestration. Vercel project linkage, root settings, build-time routing, and production health and alert configuration require operator confirmation.
- Large statements render the complete posted ledger. Phase 11 measured roughly 24–27 seconds to prepare a 10,000-entry PDF in Chromium locally. Staging latency and an operational limit remain open.
- Statements cover full posted history. Custom date ranges and opening-balance statements are unsupported.
- Service invoices retain browser-local drafts and browser print export. There is no server-side invoice history or separate PDF service.
- Administration has no approval queue, tax or fiscal-year configuration editor, or integrated health dashboard.
- Browser evidence is limited to the tested Windows Chromium environment for the release gate. Phase 10 separately ran a focused Edge smoke test. Full WCAG 2.2 AA certification was outside these checks.
