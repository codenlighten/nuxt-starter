# Nuxt starter

Our starting point for new Nuxt 4 projects: Nuxt 4, Vue 3.5, Nitro (node-server), TypeScript.

## What is in it

A small notes app, the same in all three of our starters (Next.js, Nuxt, SvelteKit), so the starters can be compared:

- `GET /`: the 20 newest notes, server-rendered on every request, and a form to add one. The form works with
  JavaScript (no reload) and without it (plain form post, 303 back).
- `POST /api/notes` (JSON, validated with zod: 400 with issues, 413 over 16 KiB, 415 if not JSON),
  `GET /api/notes?limit=&cursor=` (cursor pagination), `GET /api/health`.
- Storage behind a `NotesStore` interface, on Node's built-in `node:sqlite`: nothing native to install.
  `DATABASE_PATH` (default `:memory:`) is read and checked at start-up.
- Security headers on every response: `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`.
- Tests: Vitest unit tests (validation, store, handlers) and Playwright end-to-end tests against the production
  build, with and without JavaScript. GitHub Actions runs lint, typecheck, unit, build and e2e.

## Start a project from it

1. On GitHub: **Use this template** (or copy the folder), then `npm ci`.
2. `npm run dev`, and `npm test`, `npm run test:e2e` once to see everything pass.
3. Replace first: the notes domain (`shared/core/schema.ts`, `store.ts`), the page, and the store implementation if you
   need Postgres (implement `NotesStore`). Keep the tests' shape: one unit file per module, one e2e file per flow.

Needs Node 24 (22.13+ works). `node:sqlite` prints an experimental warning on Node 22.

## Layout

| Path | What |
|---|---|
| `shared/core/` | Framework-neutral code: schema, store, config, API handlers (shared with the other starters) |
| `app/pages/index.vue` | The page: `useFetch` of the API on the server per request, and the form |
| `server/api/` | Nitro handlers for the JSON API |
| `server/routes/notes.post.ts` | The no-JavaScript form path: validates, then 303 back with errors in a 60 s cookie |
| `nuxt.config.ts` | Security headers via `routeRules` |
| `tests/e2e/` | The shared Playwright suite |

## Choices worth knowing

- **No built-in form actions.** With JavaScript the form calls the JSON API; without it, it posts to
  `server/routes/notes.post.ts`, which sends errors back in a short-lived cookie. Two paths to keep in step: the e2e
  tests cover both.
- **CSRF is yours to handle.** Nuxt has no built-in check for form posts; `server/routes/notes.post.ts` refuses
  cross-site posts (`Origin`, `Sec-Fetch-Site`), and `tests/e2e/csrf.spec.ts` checks it. Copy that check into any new
  form route.
- `.output/` is self-contained (its own trimmed `node_modules`): copy it and run `node .output/server/index.mjs`
  (`HOST`, `PORT`).
- TypeScript is stricter by default (`noUncheckedIndexedAccess`), which caught two unchecked index reads in the
  shared core.

## Scripts

`dev`, `build`, `start`, `test` (Vitest), `test:e2e` (Playwright, builds first in CI), `typecheck`, and `npx eslint .`.

How this starter compares with the Next.js, Nuxt and SvelteKit starters, measured: `COMPARISON.md`, kept with the benchmark (not in this repository).

## Licence

MIT. See `LICENSE`.
