# Approved login designs

`user-approved.png` and `admin-approved.png` are the supplied reference images. The reference text and artwork are illustrative. The app uses functional forms with empty credentials and real authentication routes.

`baselines/` contains full-page Chromium captures from the Next.js frontend. The desktop widths nearest the references are 1534 px (User) and 1648 px (Admin). The 390 px captures show the single-column mobile adaptation.

## Regression checks

Start the local backend and frontend, then launch Chromium with a new profile, an `about:blank` tab, and `--remote-debugging-port=9388`. From the repository root run:

```powershell
node web/scripts/check-login-visual.mjs
node web/scripts/check-login-visual.mjs --visual
```

The first command checks both login forms at nine viewport sizes and Create Account at six. The second validates the protected file manifest and compares the full-page PNG baselines for all three pages. Use the same OS, browser build, fonts, and device scale when comparing PNGs. Set `LOGIN_ORIGIN` to check Flask directly, or `CHROME_DEBUG_ORIGIN` for a different debugging port. Use `--update` only after explicit approval of an authentication change. Keep the original references intact and update baseline hashes after the approved capture.

## Reference comparison

- User Login preserves the full emerald canvas, three-line headline, glowing tilted estimate card and ivory form. The sedan uses the existing local artwork. The landmark, background curves and glow were recreated as independent assets, so their contours and lighting differ from the reference.
- Admin Login preserves the 53.5% desktop split, feature list, activity preview and white form. The civic silhouette uses the existing local illustration. Wave paths, dot density and details in the building differ from the reference.
- The desktop layout preserves the reference proportions. Mobile uses a compact brand and headline above the form, with decorative previews reserved for wider screens.

## Implementation files

- Next.js: `web/app/login-form.tsx` and `web/app/login-story.tsx` replace the generic login presentation. The old `login-form.module.css` was removed.
- Flask: `frontend/templates/auth/login.html`, `admin_login.html`, `login_base.html`, `_login_artwork.html`, `_login_icon.html`, and `_login_preview.html`.
- Shared login styling and artwork: `public/static/css/login.css`, `public/static/img/auth-ambient.svg`, `auth-admin-ambient.svg`, `auth-minar.svg`, `auth-eye.svg`, and `auth-eye-off.svg`.
- Protection and verification: `web/scripts/check-login-visual.mjs`, the two approved references and baseline screenshots here, and the master instruction documents.

Phase 2 refreshed the screenshots from the finalized pages after the User Login viewport and estimate-card corrections. The approved images above remain byte-for-byte copies of the supplied references. The visual check also validates [protected file hashes](protected-files.json) and confirms that the workspace shell and its stylesheet are absent from both login pages.

The finalized Create Account reference and baselines are stored separately in [the registration review folder](../register/README.md).