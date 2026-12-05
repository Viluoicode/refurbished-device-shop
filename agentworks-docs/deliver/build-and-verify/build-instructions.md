# Build Instructions

From the repo root:

1. `npm install` — installs the frontend workspace and runs `uv sync` for the Python side.
2. `npm run dev` — starts the FastAPI backend (port 8000) and the Vite frontend (port 5173) together.
3. `npm run seed` — resets the database to the 10 sample devices and deletes every order.
4. `npm test` — Vitest, then pytest, then the Playwright e2e (which deletes `e2e.db`, starts the app itself and uses installed Chrome).

Verified 2026-12-05: install clean; dev starts both servers (proven by the e2e webServer); seed resets; all tests pass; the e2e observed zero console errors.
