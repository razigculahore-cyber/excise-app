# Excise Fee Estimator frontend

The Next.js App Router in this folder serves the calculator, saved estimates, account settings, both sign-in portals, and legal pages.
Flask serves registration and recovery pages, administration, and the API through same-origin
rewrites. The frontend uses the existing estimator and styles from Flask's
static asset paths.

Start Flask from the repository root using your local development configuration.

```powershell
uv run python run.py
```

In another terminal, start Next.js.

```powershell
cd web
npm ci
npm run dev
```

Open http://localhost:3000. Next.js uses http://127.0.0.1:5000 as the Flask
origin by default. Set `FLASK_ORIGIN` in `web/.env.local` to use another
origin. Flask remains responsible for sessions, CSRF, and permissions.


