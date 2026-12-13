# Phase 5 review — Customer Accounts

The Next.js Customer Accounts directory and profile use the existing authenticated workspace shell. The supplied dashboard reference informed the compact visualizations and panel hierarchy. The charts use the existing Pakistani rupee amounts. Flask continues to serve the same owner-scoped office API. This repository has no parallel Flask-rendered Customer Accounts page. Existing ledger, payments, statements, and CSV routes remain in place.

## Screenshots

The Chromium captures use sample customers in an isolated database. The [screenshot folder](phase-5-screenshots/) contains directory and profile views at all eight requested sizes.

- [Desktop directory](phase-5-screenshots/directory-1440x900.png), [desktop profile](phase-5-screenshots/profile-1440x900.png), and [advance position](phase-5-screenshots/advance-position-1440x900.png)
- [Tablet directory](phase-5-screenshots/directory-768x1024.png), [mobile directory](phase-5-screenshots/directory-390x844.png), and [mobile profile](phase-5-screenshots/profile-390x844.png)
- [Create](phase-5-screenshots/create-customer-1440x900.png), [edit](phase-5-screenshots/edit-customer-1440x900.png), and [archive](phase-5-screenshots/archive-confirmation-1440x900.png)
- [Empty directory](phase-5-screenshots/empty-directory-1440x900.png), [search result](phase-5-screenshots/search-result-1440x900.png), and [no matches](phase-5-screenshots/no-search-results-1440x900.png)

## Financial verification

The directory's charged and received cards sum the current page in integer cents. Balance due and advance held show the API's existing active-account portfolio totals. The profile's four cards display the account's own server-calculated values. A compact ring compares the two active-account balance totals. The profile uses separate charged and received meters on the same scale, so an overpayment can be seen directly. The bars disappear when both amounts are zero. The advance card still shows the exact credit.

| Case | Charged | Received | Balance due | Advance held |
| --- | ---: | ---: | ---: | ---: |
| Outstanding account | Rs 125,000.25 | Rs 45,000.10 | Rs 80,000.15 | Rs 0 |
| Overpaid account | Rs 24,000.40 | Rs 30,000.55 | Rs 0 | Rs 6,000.15 |
| Settled account | Rs 17,500 | Rs 17,500 | Rs 0 | Rs 0 |

## Seven skipped backend tests

The default offline suite uses the repository's SQLite test double. These tests require the opt-in PostgreSQL suite with a local isolated `TEST_DATABASE_URL` whose database name ends in `_test`.

| Test | Reason |
| --- | --- |
| `test_live_postgres_import_integrity_and_sequences` | Live import integrity and sequence behavior require PostgreSQL. |
| `test_live_postgres_migration_checksum_guard` | The live migration checksum guard requires the PostgreSQL migration runner. |
| `test_init_db_is_safe_to_run_again` | Reapplying PostgreSQL migrations requires a local PostgreSQL schema. |
| `test_real_copy_preserves_everything` | The real import requires a PostgreSQL target. |
| `test_refuses_a_target_that_already_has_data` | The import safeguard requires a populated PostgreSQL target. |
| `test_postgres_concurrent_posting` | Concurrent posting requires PostgreSQL locking semantics. |
| `test_postgres_private_table_privileges` | Private-table permissions require PostgreSQL grants and roles. |

## Files changed

- `web/app/accounts/page.tsx`, `web/app/accounts/[id]/page.tsx`, and `web/app/accounts/[id]/profile.tsx` for the directory and profile.
- `web/app/accounts/presentation.tsx` and `web/app/accounts/accounts.css` for the scoped financial UI.
- `web/app/office/components.tsx` for the supported create, edit, and archive dialogs.
- `public/static/img/customer-icons.svg`, `customer-banner.svg`, and `customer-empty.svg` for the custom vector artwork.
- This report and the Phase 5 screenshots.

## Verification results

- Backend offline suite on D: — 248 passed, 7 PostgreSQL tests skipped. The initial run on C: encountered three disk-full errors while setting up temporary SQLite databases.
- Frontend — 13 tests passed. ESLint, TypeScript, and the production build passed.
- Chromium — directory and profile fit at all eight viewports. Verified search by name, phone and CNIC, archived filtering, CSV export, create and duplicate prevention, validation feedback, edit, archive, empty-account deletion, keyboard focus return, ledger navigation, statement navigation, and cross-owner denial.
- User Login, Admin Login, and Create Account matched their protected Chromium baselines. No approved baselines were overwritten.
