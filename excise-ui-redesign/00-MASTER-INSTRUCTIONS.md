# Executive Emerald master instructions

## Finalized authentication pages

User Login, Admin Login, and Create Account are approved and permanently protected for subsequent phases.

| Page | Original approved reference | Verified visual regression baselines |
| --- | --- | --- |
| User Login | [Reference](../design-reference/login/user-approved.png) | [Desktop](../design-reference/login/baselines/user-1534x960.png), [mobile](../design-reference/login/baselines/user-390x844.png) |
| Admin Login | [Reference](../design-reference/login/admin-approved.png) | [Desktop](../design-reference/login/baselines/admin-1648x928.png), [mobile](../design-reference/login/baselines/admin-390x844.png) |
| Create Account | [Reference](../design-reference/register/approved.png) | [Desktop](../design-reference/register/signup-1534x960.png), [mobile](../design-reference/register/signup-390x844.png) |

Keep authentication components, styles, templates, scripts, artwork, and behavior frozen. The [SHA-256 manifest](../design-reference/login/protected-files.json) inventories the protected implementation, original references, and browser baselines. It covers the Next.js login routes and shared layout, Flask authentication templates and partials, registration template and field macros, shared authentication scripts and styles, registration-only assets, and the relevant backend route and security code.

## Styling boundary and regression gate

Load authenticated styles from authenticated entry points and scope them to `.workspace-shell` or the applicable authenticated module. Phase 1 tokens are scoped to `.workspace-shell` and `.ee`. Authentication still consumes shared root templates and `app.css`, which are protected by the same manifest.

Before completing an application UI phase, run the [authentication visual checks](../design-reference/login/README.md). The test verifies protected hashes, compares all three pages against the approved browser baselines, and confirms that none renders or loads the workspace shell. Preserve the original reference images separately. Baseline or protected-file updates require explicit approval of an authentication change.
