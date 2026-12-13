# Registration design review

[Approved reference](approved.png) · [Desktop](signup-1534x960.png) · [Tablet](signup-768x1024.png) · [Mobile](signup-390x844.png)

Both the Next.js frontend and direct Flask server serve the same Jinja registration page at `/signup`. The desktop implementation follows the approved emerald and ivory composition using local artwork. The existing silver sedan and civic illustration differ in model and architectural details from the reference. The background curves are redrawn as SVG. Smaller screens use a single-column layout and stack the password inputs.

The existing backend requires a username. The implementation places it beside the optional full name on desktop and stacks both on mobile. Blank password requirements display neutral indicators and become checked as the password satisfies them.

## Registration files

- `frontend/templates/auth/signup.html` and `frontend/templates/auth/_register_fields.html`
- `public/static/css/register.css`, `public/static/js/register.js`, and `public/static/img/register-waves.svg`
- `design-reference/login/protected-files.json` protects the registration implementation and all six screenshot baselines.
- This folder contains the original reference and six Chromium captures.

The owner finalized this page. The [master instructions](../../excise-ui-redesign/00-MASTER-INSTRUCTIONS.md) protect its implementation, artwork, original reference and six verified screenshot baselines alongside both login portals.
