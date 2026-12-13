# Phase 8 review — Service Invoices

## Scope

The requested `excise-ui-redesign/08-SERVICE-INVOICES.md` was absent. The root-level file with that name contained the Phase 7 Printable Statements brief. This implementation follows the Phase 8 instructions in the request and the Executive Emerald master instructions. The existing administrator-only Flask invoice tab is the application’s invoice editor. Invoices continue to use browser storage and the browser print dialog.

## Changes

- Custom emerald illustration and section links for the billing workspace.
- Responsive editor with visible quantity and rate labels on narrow screens, an itemised invoice preview, and live subtotal, applied discount, and total using the existing calculation output.
- A4 portrait print with the existing business logo and invoice data, repeated service headings, page numbers, and a closing total. Editor controls and workspace navigation are hidden in print.
- The existing invoice fields, presets, numbering, discount cap, estimate-to-invoice transfer, persistence, and permissions remain in place.

## Modified files

- `frontend/templates/admin/estimator.html` for the invoice tab and print markup.
- `public/static/js/admin-estimator.js` for the labels and display of the existing totals.
- `public/static/css/service-invoice.css` for scoped editor, preview, and A4 styles.
- `public/static/img/invoice-hero.svg` and `public/static/img/invoice-icons.svg` for the custom artwork.
- This report, Phase 8 screenshots, and two sample PDFs.

## Verification

Chromium confirmed fit at 1440×900, 1366×768, 768×1024, and 390×844. Before/after comparisons matched line amounts, amount in words, and totals for the standard invoice (Rs 4,500), a discount of Rs 125.25 (Rs 4,374.75 due), and the estimate transfer (Rs 408,190). Checks also covered the discount cap, local persistence, presets, add/remove controls, new invoice reset, print activation, and rejection of a regular user at the invoice route.

Both PDFs were generated with background graphics disabled and rendered for review. The one-page invoice and three-page 50-item invoice use A4 portrait. The long invoice repeats table headers and carries its Rs 2,125 closing total on the final page. The PDF text check found all 50 line items exactly once, in order.

- Frontend — 13 tests passed. ESLint, TypeScript, the production build, and JavaScript syntax check passed.
- Offline backend — 248 passed. Seven cases skipped because they require PostgreSQL migration, import, concurrency, or privilege semantics.
- Isolated PostgreSQL — 26 passed, covering all seven offline skips.
- User Login, Admin Login, and Create Account matched their approved screenshots. Protected-file hashes and authentication isolation passed.

## Screenshots and print samples

- [Desktop](phase-8-screenshots/invoice-1440x900.png), [laptop](phase-8-screenshots/invoice-1366x768.png), [tablet](phase-8-screenshots/invoice-768x1024.png), and [mobile](phase-8-screenshots/invoice-390x844.png)
- [Desktop editor](phase-8-screenshots/invoice-editor-1440x900.png), [mobile editor](phase-8-screenshots/invoice-editor-390x844.png), and [mobile A4 preview](phase-8-screenshots/invoice-preview-390x844.png)
- [Single-page PDF](phase-8-print-samples/service-invoice.pdf) and [three-page PDF](phase-8-print-samples/multi-page.pdf)
- [Rendered single-page output](phase-8-screenshots/print-service-invoice-1.png), [continuation page](phase-8-screenshots/print-multi-page-2.png), and [closing page](phase-8-screenshots/print-multi-page-3.png)
