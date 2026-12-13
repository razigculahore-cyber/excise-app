# Estimate Library edit verification

**Status — Passed locally in Chromium.** The browser exercised a production Next.js build with its Flask fallback and a disposable SQLite fixture. The two fixture accounts and all records were synthetic. No live service or database was used.

| Check | Browser evidence |
| --- | --- |
| Create and edit | Created estimate #8 at PKR 408,190 and opened it using **Edit** in the library. Compared all 15 restored inputs with the saved record. |
| Recalculate | Changed the title to Synthetic revised and the invoice value from PKR 5,200,000 to PKR 5,500,000. The new fee lines and PKR 418,090 total matched the existing fee engine. |
| Save and persistence | An artificially delayed request exposed **Saving…** and two clicks generated one PUT. The success notification appeared and the record remained #8. Reload showed the updated title and total and one saved estimate. |
| Unsaved changes and errors | Editing showed **Unsaved changes**. Cancelling Chrome's refresh confirmation preserved the title. A simulated failed PUT displayed the error and retained the draft and original saved record. Retrying successfully cleared the dirty state. |
| Reopen | Reopened #8 with the updated inputs and saved a separate copy as #9. |
| Ownership | Signed in as the second synthetic user. A same-origin PUT carrying that user's CSRF token returned 404. Direct navigation to Edit showed the record-not-found message. |
| Print | The library Print action used the updated title, breakdown and PKR 418,090 total. Chrome rendered one A4 portrait page. An initial check found a trailing blank page. A print-only rule scoped to the library removed it without changing the estimate document markup. |
| Responsive layout | Checked the editing panel at 1440×900, 768×1024 and 390×844 with no horizontal overflow. Verified the mobile library wraps the row layout and keeps Edit, Reopen, Print and Delete visible together. |
| Flask/Jinja | Opened the direct Flask library and clicked Edit. Verified the updated title and invoice value were populated. The full browser walkthrough used Next.js. |

## Browser artifacts

- [Estimate Library on desktop](library-desktop.png)
- [Mobile library with row actions](library-mobile-actions.png)
- [Edit on desktop](edit-desktop.png)
- [Edit on tablet](edit-tablet.png)
- [Edit on mobile](edit-mobile.png)
- [Updated A4 estimate PDF](updated-estimate-a4.pdf)

## Changes and test results

- `web/app/calculator-form.tsx` and `frontend/templates/app/calculator.html` add an inline title and editing status.
- `web/app/estimates/page.tsx` and `frontend/templates/app/estimates.html` give Edit primary emphasis alongside Reopen.
- `public/static/css/calculator.css` styles the responsive editing panel. `public/static/css/saved-estimates.css` scopes the blank-page fix to Estimate Library printing.
- `public/static/js/estimator.js` adds dirty-state tracking, browser leave protection and save feedback. `tests/test_calculator.py` allows the edit lifecycle and still checks the original script contents outside that lifecycle.
- Offline backend suite passed with 249 tests and seven PostgreSQL-specific skips. Frontend tests passed with 13 tests. ESLint, standalone TypeScript and the production Next.js build passed. PostgreSQL and other browser engines were outside this local verification.

No authentication pages, financial rules, approved screenshot baselines or live systems were changed during this verification. No Git commit, branch, tag, push or deployment was made.
