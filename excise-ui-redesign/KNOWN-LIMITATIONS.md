# Known limitations

- Statements cover full posted history. The document period reflects the first and last posted entries. Custom date ranges and opening-balance statements are unsupported.
- Invoice drafts are stored in the administrator’s browser. PDF export uses browser print. The application has no server-side invoice history or separate PDF service.
- The ledger retrieves the existing full statement payload for filters and pagination. Print preview renders every posted statement row.
- Administration has no account approval queue, tax or fiscal-year configuration screens, or system-health dashboard.
- The local security and accessibility checks do not constitute a penetration test or a WCAG 2.2 AA certification.
- Firefox and WebKit were unavailable on the QA machine. Production topology, mail delivery, monitoring and disaster recovery remain staging checks.
