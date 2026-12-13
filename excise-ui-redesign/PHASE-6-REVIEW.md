# Phase 6 review — Customer Ledger and Payments

The ledger opens from the existing Customer Accounts profile. The emerald banner, four balance cards, receipts chart, and transaction workspace sit inside the approved shell. The profile and statement retain their existing layouts.

## Implementation

- The ledger shows charged, received, due, and advance amounts separately. The chart compares charges and receipts on a shared scale and exposes the exact amounts as text.
- Search matches description, reference, and payment method. Type, posting status, and inclusive date filters operate on the existing statement entries. Pagination preserves chronological order and uses the server’s running balance on every row.
- Add Charge and Record Payment use the existing validated fields and payment methods. The due and advance previews use integer cents and update as the amount changes. The API response supplies the confirmed totals.
- The receipt shows the entry’s original amount, date, reference, description, payment method, posting status, and available audit information. The void dialog requires a reason. Voided entries stay visible with their original audit details.
- The module uses native dialogs, a submission guard, inline server errors, reduced-motion support, and mobile transaction cards. It keeps the existing CSV export and printable statement links.

## Files changed

- `web/app/accounts/[id]/page.tsx` mounts the ledger at the original anchor and refreshes the profile’s existing recent-activity data after a confirmed transaction.
- `web/app/accounts/[id]/ledger.tsx` renders the dashboard, chart, filters, table, and transaction dialogs.
- `web/app/accounts/[id]/ledger.css` contains scoped styles.
- `public/static/img/ledger-hero.svg` contains the financial-document and payment-card artwork. `public/static/img/ledger-icons.svg` supplies the duotone symbols for entries, wallet, warning, receipt, search, export, and feedback.
- This report and the Phase 6 Chromium screenshots.

## Scope and limitations

Flask supplies the owner-scoped ledger API and has no separate Jinja ledger view. The ledger loads the existing complete statement payload for client-side search and pagination. The performance of very large ledgers was outside the fixture coverage. The chart displays aggregate charges and receipts. Chronological running balances remain in the transaction list.

## Financial regression

The Chromium fixture captured the existing Flask statement payload before posting through the redesigned UI. Its charged, received, balance, and running balances matched the expected values. Search and pagination continued to display the original server values.

| Fixture | Verified result |
| --- | --- |
| Empty account | No transactions and no outstanding balance |
| Same-date charges and partial payment | Rs 143,000.65 charged, Rs 45,000.10 received, and Rs 98,000.55 due |
| Voided charge | The original entry remained visible and its running balance stayed at Rs 98,000.55 |
| Partial-payment preview | Rs 10,000.15 would leave Rs 88,000.40 due |
| Overpayment and duplicate-submit guard | A double submission of Rs 100,000.65 recorded one payment and left Rs 2,000.10 advance |
| Charge against an advance | A Rs 500.05 charge reduced the advance to Rs 1,500.05 |
| Voided payment | Voiding the overpayment restored Rs 98,500.60 due and kept the audit reason |
| Full settlement across pages | A Rs 25.25 payment after 25 same-date charges showed a zero running balance on page two and in filtered results |

Chromium also verified cross-owner statement and void denial and opened the existing printable statement. Backend tests covered CSRF and CSV behavior.

## Test results

- Frontend tests — 13 passed. ESLint, standalone TypeScript, and the production build passed.
- Offline backend suite — 248 passed, seven PostgreSQL-only skips.
- Isolated PostgreSQL suite — 26 passed, including all seven offline skips below. The run used a disposable localhost PostgreSQL 18 cluster and test schemas.

| Offline skip | Why PostgreSQL is required |
| --- | --- |
| `test_live_postgres_import_integrity_and_sequences` | Verifies imported identities and PostgreSQL sequence advancement. |
| `test_live_postgres_migration_checksum_guard` | Verifies checksum enforcement in the live migration runner. |
| `test_init_db_is_safe_to_run_again` | Reapplies schema migrations on PostgreSQL. |
| `test_real_copy_preserves_everything` | Imports a SQLite source into a PostgreSQL target. |
| `test_refuses_a_target_that_already_has_data` | Verifies the import safeguard against a populated PostgreSQL target. |
| `test_postgres_concurrent_posting` | Exercises PostgreSQL owner locking under concurrent posting. |
| `test_postgres_private_table_privileges` | Inspects PostgreSQL private-table grants. |

## Chromium screenshots

The [screenshot folder](phase-6-screenshots/) includes captures at 1920×1080, 1534×960, 1440×900, 1366×768, 1024×768, 768×1024, 390×844, and 360×800.

- [Complete ledger](phase-6-screenshots/complete-ledger-1440.png), [desktop workspace](phase-6-screenshots/ledger-1440x900.png), [tablet](phase-6-screenshots/ledger-768x1024.png), and [mobile](phase-6-screenshots/ledger-390x844.png)
- [Desktop transactions](phase-6-screenshots/transactions-1440x900.png), [mobile transaction cards](phase-6-screenshots/transactions-390x844.png), [search](phase-6-screenshots/search-results-1440x900.png), [no matches](phase-6-screenshots/no-results-1440x900.png), and [empty ledger](phase-6-screenshots/empty-ledger-1440x900.png)
- [Add charge](phase-6-screenshots/add-charge-1440x900.png), [record payment](phase-6-screenshots/record-payment-1440x900.png), [partial-payment preview](phase-6-screenshots/partial-payment-preview-1440x900.png), [overpayment preview](phase-6-screenshots/overpayment-preview-1440x900.png), and [mobile payment](phase-6-screenshots/record-payment-390x844.png)
- [Transaction receipt](phase-6-screenshots/transaction-detail-1440x900.png) and [void confirmation](phase-6-screenshots/void-confirmation-1440x900.png)

## Protected-page verification

User Login, Admin Login, and Create Account matched their approved Chromium baselines. Protected-file hashes and authentication isolation passed. The existing Customer Accounts presentation, application shell, earlier modules, statement layout, Flask API, and database schema were left intact.
