# PHASE 5 — CUSTOMER ACCOUNTS | PREMIUM EXECUTIVE EMERALD

Act as a Senior UI/UX Designer and Frontend Architect. Redesign the Customer Accounts module with a distinctive, premium financial management interface rather than a generic dashboard.

Maintain the approved Executive Emerald design language while introducing unique visual elements specifically for Customer Accounts.

## 1. Unique Visual Styling

- Premium emerald-to-forest-green gradients.
- Warm ivory workspace with refined white surfaces.
- Subtle curved decorative patterns in financial summary cards.
- Elegant mint-green highlights.
- Soft layered shadows and thin borders.
- Rounded cards with 16–20px corner radius.
- Sharp SVG icons with custom duotone icon containers.
- Professional typography with strong financial number hierarchy.
- Subtle hover transitions and micro-interactions.
- Refined customer avatars using initials.
- Tabular numerals for financial amounts.
- Consistent spacing without excessive empty areas.

Avoid excessive gradients, heavy shadows, unnecessary animations and generic Bootstrap-style components.

## 2. Customer Accounts Directory

Create a premium customer management workspace.

### Page Header

- Customer Accounts heading.
- Supporting description.
- Total customer count, where available.
- Prominent Add Customer button with icon.
- Subtle decorative emerald artwork within the header.

### Financial Overview Cards

Create four visually distinct summary cards using actual application data:

- Total Charged — emerald styling.
- Total Received — soft green styling.
- Balance Due — warm amber styling.
- Advance Held — soft teal styling.

Each card should contain:

- Custom SVG icon.
- Clear financial label.
- Prominent PKR amount.
- Subtle decorative background pattern.
- Supporting description explaining the amount.

Do not display fabricated growth percentages, trends or statistics.

### Customer Search and Filters

- Premium search input with search icon.
- Existing supported search fields.
- Account status filters.
- Clear Filters action.
- Customer count and results indicator.
- Export action only if already supported.

### Customer Directory Table

Design a modern financial table with:

- Customer avatar and name.
- Existing contact information.
- Account status.
- Total charged.
- Total received.
- Balance due.
- Advance held.
- Available customer actions.

Use subtle alternating row backgrounds, refined separators, accessible hover states and right-aligned monetary values.

Clearly distinguish outstanding debt from advance payments.

Use existing pagination behavior.

## 3. Customer Detail Page

Create a distinctive customer profile dashboard.

### Customer Profile Banner

- Premium emerald gradient banner.
- Subtle flowing wave patterns.
- Large customer initials avatar.
- Customer name and existing account information.
- Account status indicator.
- Existing contact details.
- Edit Customer action where supported.
- Back to Customers navigation.

### Financial Summary

Display four coordinated financial cards:

- Total Charged.
- Total Received.
- Balance Due.
- Advance Held.

Use clear typography, consistent currency formatting and meaningful icons.

Highlight Balance Due when money is outstanding and Advance Held when the customer has an available credit.

Never display misleading negative debt or double-count advances.

### Customer Account Overview

Create an organized two-column desktop layout:

Left section:
- Customer profile information.
- Existing contact and account details.
- Account status.
- Existing account management actions.

Right section:
- Financial position summary.
- Recent transactions, if supported.
- Navigation to the existing ledger.
- Navigation to customer statements.

Use existing account data only.

## 4. Signature Design Elements

Introduce the following unique design elements to distinguish Customer Accounts from other modules:

- Emerald profile banners with subtle geometric artwork.
- Financial cards with custom line-art illustrations.
- Customer initials avatars with coordinated background colors.
- Elegant account-status indicators.
- Refined financial balance visualization using actual amounts.
- Compact quick-action panels.
- Smooth, restrained card hover effects.
- Premium empty-state illustrations.
- Skeleton loading states matching the final layout.
- Accessible contextual action menus.

All decorative artwork must remain crisp at different screen resolutions. Prefer SVG and CSS over low-resolution raster images.

## 5. Customer Management Dialogs

Redesign existing Create Customer, Edit Customer and Archive Customer dialogs where supported.

- Clean rounded modal containers.
- Clear headings and supporting descriptions.
- Properly aligned form fields.
- Accessible validation messages.
- Consistent primary and secondary buttons.
- Confirmation before destructive actions.
- Loading states and duplicate-submit prevention.
- Keyboard navigation and focus management.

Preserve existing fields, validation and backend functionality.

## 6. Responsive Design

Desktop:
- Four financial summary cards in one row where space permits.
- Full-width customer directory.
- Two-column customer detail layout.

Tablet:
- Two-column financial summary cards.
- Adaptive customer table.
- Responsive customer profile layout.

Mobile:
- Compact financial cards.
- Customer cards or responsive table presentation.
- Stacked customer profile sections.
- Accessible touch targets.
- No horizontal page overflow.

Ensure no overlapping elements, clipped content, unnecessary nested scrollbars or pixelated artwork.

## 7. Financial and Functional Protection

Preserve all existing:

- Customer data model.
- Account balances.
- Charge and payment calculations.
- Outstanding debt calculations.
- Advance payment calculations.
- Search functionality.
- Customer ownership restrictions.
- Role permissions.
- APIs and routes.
- CSRF protection.
- Validation rules.
- Database records.
- Ledger and statement navigation.

Do not invent new financial rules, customer fields, statistics or unsupported features.

Do not redesign the complete ledger, payment workflow or printable statements yet. Those belong to subsequent phases.

## 8. Non-Negotiable Design Protection

The following approved pages and modules are LOCKED:

- User Login.
- Admin Login.
- Create Account.
- Phase 1 Design System.
- Phase 2 Application Shell.
- Phase 3 Vehicle Fee Calculator.
- Phase 4 Saved Estimates.

Do not change their appearance, assets, templates, styles or functionality.

Protect all authentication files listed in the existing protected-file manifest, including Flask/Jinja and Next.js implementations.

Use Customer Accounts-specific scoped CSS.

Do not modify global styles in a way that affects previously approved screens.

## 9. Mandatory Visual Verification

Capture actual Chromium screenshots at:

- 1920×1080
- 1440×900
- 1366×768
- 1024×768
- 768×1024
- 390×844
- 360×800

Capture screenshots of:

- Customer Accounts directory.
- Customer Detail page.
- Financial summary cards.
- Create Customer dialog.
- Edit Customer dialog.
- Archive confirmation, if supported.
- Empty state.
- Search results.
- Mobile customer directory.
- Mobile customer detail.

Review and refine the actual rendered screenshots before completing the phase.

Save screenshots under:

`excise-ui-redesign/phase-5-screenshots/`

## 10. Testing and Deliverables

- Inspect the actual repository before implementation.
- Verify Next.js and Flask implementations wherever applicable.
- Compare customer balances before and after redesign.
- Test supported customer management actions.
- Test search and filters.
- Verify role permissions and ownership restrictions.
- Run frontend and backend tests.
- Run ESLint.
- Run TypeScript checks.
- Run production build.
- Verify all protected authentication screenshot baselines.

Provide actual screenshots, modified files, test results, financial regression results and any remaining limitations.

The final design should look like a premium, professionally designed financial management product, not a basic administrative CRUD dashboard.

Complete Phase 5 only and stop for review. Do not proceed to Phase 6.

