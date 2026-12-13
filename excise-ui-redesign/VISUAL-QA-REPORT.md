# Visual QA report

## Estimate Library Edit checkpoint - 26 November 2026

The Executive Emerald editing panel passed Chromium checks at 1440 x 900, 768 x 1024 and 390 x 844 without horizontal overflow. Edit uses primary emerald styling alongside the outlined Reopen action. All four row actions remained available on mobile. [Desktop](estimate-edit-verification/edit-desktop.png) | [Tablet](estimate-edit-verification/edit-tablet.png) | [Mobile](estimate-edit-verification/edit-mobile.png) | [Mobile library actions](estimate-edit-verification/library-mobile-actions.png)

The library Print action used the revised title, fee breakdown and PKR 418,090 total. After the scoped print fix removed a trailing blank page, Chromium generated one A4 portrait page. [Verified PDF](estimate-edit-verification/updated-estimate-a4.pdf)

## Responsive and browser coverage

Chrome 157 ran 25 view checks at each of 11 sizes, for 275 view and viewport combinations. Sizes were 2560×1440, 1920×1080, 1534×960, 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 430×932, 390×844 and 360×800. The same complete matrix included the Phase 8 invoice editor and preview. The document-width check found zero horizontal page overflows. Scrolling inside documents and tables was reviewed with representative captures. It was not exhaustively measured for every record length.

Edge 158 independently passed calculator total, mobile drawer, ledger filtering, statement rendering, PDF creation and estimate transfer to invoice. Chrome and Edge are two Chromium implementations. Firefox and Safari/WebKit were unavailable. The widths use viewport emulation rather than physical devices.

## Portfolio index

The [full screenshot portfolio](phase-10-screenshots/) uses synthetic accounts and includes representative desktop, laptop, tablet and mobile views.

| Area | Representative captures |
| --- | --- |
| Authentication | [User Login](phase-10-screenshots/user-login-1440x900.jpg), [Admin Login](phase-10-screenshots/admin-login-1440x900.jpg), [Create Account](phase-10-screenshots/create-account-390x844.jpg), [recovery request](phase-10-screenshots/forgot-password-390x844.jpg) |
| Calculator and saved estimates | [Desktop calculator](phase-10-screenshots/calculator-1440x900.jpg), [laptop calculator](phase-10-screenshots/calculator-1280x720.jpg), [saved estimates](phase-10-screenshots/saved-estimates-768x1024.jpg) |
| Customers and ledger | [Directory](phase-10-screenshots/customer-directory-1440x900.jpg), [profile](phase-10-screenshots/customer-profile-768x1024.jpg), [ledger](phase-10-screenshots/ledger-1440x900.jpg), [mobile register](phase-10-screenshots/ledger-transactions-390x844.jpg) |
| Ledger actions | [Add charge](phase-10-screenshots/charge-1440x900.jpg), [mobile payment](phase-10-screenshots/payment-390x844.jpg), [transaction receipt](phase-10-screenshots/transaction-receipt-1440x900.jpg), [void confirmation](phase-10-screenshots/void-confirmation-1440x900.jpg) |
| Documents | [Statement workspace](phase-10-screenshots/statement-1440x900.jpg), [mobile statement](phase-10-screenshots/statement-mobile-document-390x844.jpg), [invoice editor](phase-10-screenshots/invoice-editor-1280x720.jpg), [mobile invoice preview](phase-10-screenshots/invoice-preview-390x844.jpg) |
| Administration | [Dashboard](phase-10-screenshots/admin-dashboard-1440x900.jpg), [mobile users](phase-10-screenshots/user-management-390x844.jpg), [profile](phase-10-screenshots/admin-user-profile-1440x900.jpg), [activity](phase-10-screenshots/admin-activity-1440x900.jpg), [estimate list](phase-10-screenshots/admin-estimate-list-1440x900.jpg), [estimate detail](phase-10-screenshots/admin-estimate-detail-1440x900.jpg) |
| Supporting routes | [Account settings](phase-10-screenshots/account-settings-1440x900.jpg), [business settings](phase-10-screenshots/business-settings-1440x900.jpg), [design system](phase-10-screenshots/design-system-1440x900.jpg), [terms](phase-10-screenshots/terms-1440x900.jpg), [privacy](phase-10-screenshots/privacy-1440x900.jpg) |

## Accessibility checks and findings

The Chrome accessibility trees for the 25 inspected views had no exposed unnamed buttons, textboxes, searchboxes, comboboxes or checkboxes in the scanned state. Keyboard checks verified focus stayed in the mobile drawer when tabbing, Escape closed it and focus returned to the trigger. Desktop collapse updated its expanded state. The add-charge and record-payment dialogs focused the amount field at desktop and mobile sizes. The portfolio was exercised under reduced motion. Landmarks, headings, financial labels, text status and icon use were spot-checked visually. Source palette spot-checks were 14.14:1 for primary text on ivory, 6.29:1 for muted text on white, 6.52:1 for white on primary emerald, and 7.76:1 for forest text on mint. The check does not cover every error state, control size, color pair or screen-reader/browser combination.

| Finding on a locked design | Observed effect |
| --- | --- |
| Mobile invoice amounts can wrap within a monetary value | With a seven-figure rate at 390 px, digits wrapped across lines in the summary cards and preview. The value remained present and the page did not overflow. Reserve width or group digits in a separately approved Phase 8 change. |
| Calculator print defaults to US Letter in Chromium | The standard reference produced a populated first page and a visually blank second page. Its media box was 612×792 pt, so it does not meet the requested A4-only print criterion. A separate approved print correction is needed. |
| Settings pages have simpler visual hierarchy | Business and account settings use basic form panels. They rendered within the viewport. Any restyling should be reviewed against the current workspace conventions. |

The original authentication baselines matched without regeneration. Other approved designs were reviewed against prior captures, with new synthetic fixture content where appropriate. There is no claim of full visual equivalence for every authenticated screenshot or WCAG 2.2 AA conformance.
