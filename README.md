# Chameo

**Simulate before you execute.** An AI scenario simulation workspace for founders and builders.

Chameo models stakeholder interactions over multiple rounds. Results expose assumptions, subjective support and risk signals, and suggested next steps. It is not predictive market research or financial advice.

## Development

Requires Node.js 22+ and npm. Install dependencies using the lockfile:

```sh
npm ci
cp .env.example .env
npm run server
```

In a second terminal:

```sh
npm run dev
```

Visit the URL printed by Vite for the landing page; enter the workspace at /app. Demo mode works without keys. The frontend proxies /api to localhost:8787. A rule-based demo adjusts numerical signals according to initial variables and previous turns; it does not call AI.

## Live AI

Set OPENROUTER*API_KEY and OPENROUTER_MODEL in the server-only environment. Choose an available OpenRouter model supporting text completions and JSON output. Set a long random LIVE_ACCESS_CODE, then use it in Live AI mode. Never commit credentials or put them in VITE*\* variables. Assign a provider-side spending limit before enabling paid runs. A run makes at most 30 sequential model calls and stops on invalid responses or provider failure. The code does not estimate actual provider charges. Live provider access must be tested with your own credentials.

## Supabase

Create a Supabase project; run supabase/schema.sql in the SQL editor. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY only on the backend. RLS is enabled and direct access by anon/authenticated roles revoked. The server uses a random HttpOnly browser session cookie to isolate history and stores the SHA-256 digest, not the raw cookie. If persistence is unconfigured or fails, successful results are stored in browser local storage instead. Browser history is not account-based authentication; do not use for confidential scenarios or public multi-tenant production without adding proper authentication and access control. Do not share live access codes publicly.

## Build & run

```sh
npm run test
npm run build
npm start
```

The build generates index.html locally via scripts/entry.mjs. It is intentionally ignored in Git, as are build outputs and environment secrets. Node serves the compiled frontend and API from one origin. For public production, use a Node-capable host with HTTPS, configure secrets in its dashboard, set NODE_ENV=production, and implement user authentication, durable quotas and rate limiting. GitHub Pages alone cannot execute the Node backend.

## Structure

- src/ — React, TypeScript and styles
- server/ — Node/Express API, simulation orchestration, OpenRouter and Supabase
- supabase/ — database migration
- tests/ — engine tests
- public/ — approved brand logo
- scripts/ — generated Vite entry

## Current limits

Demo is deterministic and explicitly labeled. Live agents are fictional model personas, not real people. Scores are heuristic and scenarios do not access actual market data. Live AI and database persistence require credentials and integration testing. History uses local storage and optional Supabase; no user accounts, billing or production-grade abuse prevention yet. No x402.

## Landing page

The Spline Scene hero integrates the user-provided 21st.dev component by @serafimcloud (MIT) and its supplied hosted scene. The scene loads from prod.spline.design, requires supported graphics and internet access, and falls back to the Chameo logo if unavailable. The dashboard and simulation API remain independent of the 3D scene. HTML overlays from third-party scenes are disabled.
