# Phase 11 remediation report

## Authorized changes

Only these application files changed.

- `public/static/css/calculator.css` adds a named A4 portrait page and print-only spacing, typography, emerald borders and break rules. The reference changed from two US Letter pages to one A4 page. An extended 50-row fixture printed on three A4 pages with repeated headers and ordered rows.
- `public/static/css/service-invoice.css` adds small-screen financial layout rules. At 360, 390 and 430 px, the tested Rs 1,000,000.25 line amount and Rs 999,875.75 invoice total remained on a single line inside their cells. The existing formatting and arithmetic were preserved.

The interactive calculator, protected authentication files, statement and ledger implementation, financial formulas, permissions and databases were outside the changes.

## Evidence

- Calculator PDFs [before](phase-11-verification/calculator-before.pdf), [after](phase-11-verification/calculator-after.pdf), and [pagination fixture](phase-11-verification/calculator-pagination-fixture.pdf).
- Mobile invoice [before at 390 px](phase-11-verification/invoice-before-390x844.jpg), [after at 360 px](phase-11-verification/invoice-after-360x800.png), [after at 390 px](phase-11-verification/invoice-after-390x844.png), and [after at 430 px](phase-11-verification/invoice-after-430x932.png).
- [75-entry statement](phase-11-verification/statement-75-transactions.pdf) and [50-item invoice](phase-11-verification/invoice-50-items.pdf).

## Ledger PDF investigation

The Phase 10 synthetic fixture was rerun in Chrome 157 on the same workstation class and local SQLite fixture. Load measures include the readiness poll. Database suites and other checks were running on the workstation, so this is a diagnostic comparison rather than a controlled A/B benchmark.

| Entries | Phase 10 PDF | Phase 11 PDF | Phase 11 statement ready | Phase 11 used V8 heap at statement | Chromium DOM nodes |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0.257 s | 0.350 s | 0.389 s | 5.59 MiB | 7,338 |
| 1,000 | 1.401 s | 1.764 s | 0.379 s | 6.86 MiB | 19,057 |
| 5,000 | 7.598 s | 10.031 s | 1.347 s | 11.82 MiB | 66,932 |
| 10,000 | 30.679 s | 24.160 s | 3.761 s | 20.76 MiB | 132,912 |

The 10,000-entry ledger took 3.062 s to display. Its statement payload was 3,926,962 bytes with a median fetch-and-parse time of 939 ms. Search was 22 ms, status filtering 44 ms and next page 40 ms. The final balance, page-two balance, reference-filtered balance and posted statement row count matched fixture expectations.

The statement materializes the complete posted table before print. The render included no inline SVG in the 10,000-entry paper DOM. Browser document layout and print pagination account for most of the observed elapsed time. The evidence does not isolate React commit costs or the underlying browser pagination sub-stages. No ledger or statement optimization was applied, so the timing difference is run-to-run variation. A prototype with separate approval should preserve row order, running balances, repeated headers, page numbering and PDF accessibility before a release decision.

A second 10,000-entry Chrome diagnostic produced 9,656 posted rows and 57,936 table cells, one loaded logo image and zero inline SVGs in the printed document. Statement readiness was 3.228 s and PDF preparation took 27.457 s. Chromium recorded five layout operations totaling 11.097 s, nine style recalculations totaling 1.917 s, and 0.001 s of additional script execution during that print window. The total recorded renderer task time was 18.510 s. These aggregate counters support focusing future profiling on full-table layout and pagination. They cannot split the browser pagination, painting and serialization time precisely.
