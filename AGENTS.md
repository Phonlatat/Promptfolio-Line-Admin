<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Project Context & Past Incident Guardrails

Before modifying Auth, Database, API routes, or `/admin` UI, read [`docs/incident-report.md`](./docs/incident-report.md) to avoid repeating known issues:
- **Missing `.env` → `ECONNREFUSED`**: Always check for `.env` / `.env.local` (`DATABASE_URL`) first when diagnosing Prisma `ECONNREFUSED` errors, and wrap API Route Handlers in `try/catch` returning JSON `{ error }`.
- **Safe Client JSON Parsing**: Never call bare `await res.json()` on error responses; use `await res.json().catch(() => ({}))`.
- **Admin Design System**: Keep `/admin/*` aligned with the Warm Minimal palette (`#f6f2ea` canvas, `#fbf9f5` cards, `#e2dacb` borders, `amber-800/900` & `stone-900` accents), reuse `src/lib/admin-styles.ts` and `src/components/AdminUI.tsx`, and use `m` (not `motion`) from `framer-motion`.
