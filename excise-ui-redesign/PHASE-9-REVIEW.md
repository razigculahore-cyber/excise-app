# Phase 9 review — Administration

## Scope and implementation

The Phase 9 file was absent from `excise-ui-redesign/`. The root-level file contained installation instructions. This implementation follows the pasted Phase 9 brief and the Executive Emerald master instructions.

The existing Flask Users route now serves as the overview. Four cards show current users, active accounts, administrators, and saved estimates using the records already loaded by that route. The status chart shows active and disabled flags. The registration chart groups current accounts by their creation month and displays the six most recent months with registrations. Its counts exclude deleted records.

The directory adds name and username search, role and status filters, client-side pagination, and responsive account cards. Contextual menus and confirmation dialogs use the existing permission checks, CSRF fields, and form endpoints. The Super Admin profile includes the stored email when present. Existing flash messages confirm writes after the server responds.

The administrative estimate list and detail use the same design, preserving read-only access and the existing estimator and invoice links. The Super Admin activity timeline preserves timestamps, IP addresses, event descriptions, and existing user and sign-in filters. Its search applies to the displayed events.

## Modified files

- `frontend/templates/admin/command_base.html` and the admin user, estimate, action, and activity templates.
- `public/static/css/admin-command.css` and `public/static/js/admin-command.js` for scoped presentation and interactions.
- `public/static/img/admin-command-hero.svg` and `admin-command-icons.svg` for architectural artwork and administrative icons.
- This review and the Phase 9 screenshots.

## Screenshots

- [Desktop overview](phase-9-screenshots/dashboard-1440x900.png), [tablet overview](phase-9-screenshots/dashboard-768x1024.png), and [mobile overview](phase-9-screenshots/dashboard-390x844.png)
- [Analytics](phase-9-screenshots/analytics-1440x900.png), [desktop users](phase-9-screenshots/users-1440x900.png), and [mobile users](phase-9-screenshots/users-390x844.png)
- [User profile](phase-9-screenshots/user-profile-1440x900.png), [add user](phase-9-screenshots/add-user-1440x900.png), and [disable confirmation](phase-9-screenshots/confirm-disable-1440x900.png)
- [Audit history](phase-9-screenshots/activity-1440x900.png), [estimate list](phase-9-screenshots/estimates-1440x900.png), [estimate detail](phase-9-screenshots/estimate-review-1440x900.png), and [no matching users](phase-9-screenshots/empty-search-1440x900.png)

## Scope limits

Next.js continues to provide the existing shell, login, and workspace links. Flask renders the management routes. The application has no dedicated approval queue, editable tax or fiscal-year configuration screen, or system health feed. The account chart uses flags already in the app. The customer statement, service invoice, calculator, and customer-facing saved estimate implementations were outside the Phase 9 changes.

## Verification

- Chromium fit checks passed at 1920×1080, 1534×960, 1440×900, 1366×768, 1024×768, 768×1024, 390×844, and 360×800.
- The fixture showed 20 directory accounts, 17 active accounts, two administrators, and one saved estimate. Browser tests checked the totals and status distribution against those records, exercised user and activity filters, paginated the directory, and confirmed the no-results state.
- Browser tests created a temporary user and verified cancel, disable, enable, promote, revoke, password reset, and deletion. Regular users received HTTP 403 for the four admin routes, a regular administrator received HTTP 403 for Super Admin views, and a Super Admin could review an estimate but received HTTP 404 from its owner-only delete endpoint. The saved Rs 408,190 estimate was displayed without recalculation.
- Print-media browser checks confirmed isolation. Raster comparisons against the previous fixtures matched pixel-for-pixel on both calculator pages, the customer statement, and the service invoice. The print implementations and financial configuration were unchanged.
- Frontend — 13 tests passed. ESLint, TypeScript, production build, and admin JavaScript syntax checks passed.
- Offline backend — 248 passed and seven PostgreSQL-only cases skipped. The final admin-specific offline rerun passed 48 tests.
- Isolated PostgreSQL — 74 passed. The run included the seven offline skips whose assertions depend on PostgreSQL import sequences, migration checksum and replay behavior, populated-target safeguards, concurrency, and table privileges.
- User Login, Admin Login, and Create Account matched their approved screenshot baselines. Protected-file hashes and authentication isolation passed.
