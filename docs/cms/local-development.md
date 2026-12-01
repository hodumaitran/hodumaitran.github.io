# CMS — Local development (Windows / PowerShell)

Everything below runs against a **local** Supabase stack in Docker. No cloud project, no production credentials.

## Prerequisites
- Node 22+, npm 10+
- Docker Desktop running (`docker info` must succeed)
- The Supabase CLI is a project dev-dependency (`supabase@2.x`, pinned to 2.x because it uses `supabase/config.toml`). Always call it through npm/npx — no global install needed.

## First-time setup
```powershell
npm ci
npm run db:start          # pulls images first time; applies supabase/migrations/*
npm run env:local         # writes PUBLIC url + anon key to .env.development.local (git-ignored)
```
Provision the first administrator (local):
```powershell
$env:ADMIN_EMAIL = "you@example.com"
$env:ADMIN_PASSWORD = "<12+ characters>"
npm run admin:provision:local
Remove-Item Env:ADMIN_PASSWORD
```
Idempotent: re-running keeps the existing password. To change it: `node scripts/provision-admin.mjs --local --reset-password` (call node directly; PowerShell drops flags passed through `npm run … --`).
Then:
```powershell
npm run dev               # run from PowerShell, not Git Bash (see Troubleshooting)
```
- Public site: http://127.0.0.1:5173/
- Admin: http://127.0.0.1:5173/#/admin/login
- Supabase Studio: http://127.0.0.1:54323 · Local mailbox (password-reset emails): http://127.0.0.1:54324

## Daily commands
| Command | Purpose |
|---|---|
| `npm run db:start` / `db:stop` | start / stop the stack |
| `npm run db:reset` | drop DB, replay all migrations (also proves migrations are replayable) |
| `npm run db:types` | regenerate `src/cms/database.types.ts` from the live schema |
| `npm run typecheck` · `npm run lint` · `npm run build` | quality gates |
| `npm test` | integration + unit tests (needs the stack running) |

After editing a migration: `npm run db:reset` (a plain `db:start` does **not** re-apply edited files), then `npm run db:types`.

## Security model (summary)
- **Admin = a row in `public.admin_users`.** Decided by `public.is_admin()` inside Postgres; never from JWT metadata the client can edit.
- `admin_users` has **no client write policy**: rows are only created with the `service_role` key (the provisioning script).
- RLS is enabled on every table. `anon` can only `SELECT` the *current* rows of `content_snapshots` (and call `get_published_site()`); everything else is denied by grants **and** policies.
- Public registration is off (`[auth] enable_signup = false`). Note: `[auth.email] enable_signup` must stay `true` — despite its name it enables the email/password *provider*; setting it `false` disables all email logins. `tests/auth` proves sign-up is rejected.
- Storage: uploads go to `media-private` (admin only); publishing copies to `media-public` (world-readable by URL, not listable, admin-only writes). Object names must be `<uuid>.(webp|png|jpg|pdf)`; MIME + 5 MiB limit enforced by the bucket.
- The browser only ever receives the **anon** key. `src/cms/lib/supabase.ts` refuses `service_role` / `sb_secret_` keys at startup, and a test scans a production build for leaked keys.

## Local vs production configuration
| | Local | Production (later) |
|---|---|---|
| URL / anon key | `.env.development.local` (git-ignored; loaded only by `vite` dev) | CI secrets / `.env.production.local` |
| service_role | never written to a file; read from `supabase status` by scripts/tests | shell env var for the one-off provisioning only |
| Auth config | `supabase/config.toml` | must be re-applied in the hosted dashboard (signup off, redirect URLs, password length, SMTP) |

`vite build` does **not** read `.env.development.local`, so local keys cannot leak into a production build.

## Admin routing (decision)
Admin uses **HashRouter**: `/#/admin/login`, `/#/admin/dashboard`, … GitHub Pages cannot rewrite deep links, but the part after `#` is never sent to the server, so refresh and deep links always work. Public URLs are unchanged (`/` only). `main.jsx` lazy-loads either the public app or the admin app, so visitors never download admin code. Password-reset emails land on `/?cms=reset&code=…` (PKCE) and are forwarded to `#/admin/reset-password`.

## Tests (`npm test`)

Needs the local stack running (`npm run db:start`). Tests refuse to run against a non-loopback API URL.

| Folder | Environment | What it proves |
|---|---|---|
| `tests/db`, `tests/auth`, `tests/media` | Node → **real** Postgres / Auth / Storage | RLS, constraints, publishing, storage policies, login/logout/reset, dashboard RPC, upload pipeline |
| `tests/security` | Node (runs a production build) | no service_role / secret key in the bundle; admin code not in the public entry chunk |
| `tests/unit` | Node | validation rules, key guard |
| `tests/components` | jsdom + Testing Library | DataTable, forms, dialogs, toasts, states, uploaders (validation), layout, sidebar, route guard |

Component tests supply an auth *state* to the UI; authorization itself is only ever proven against the real database. Browser checks (Playwright) and axe-core audits are run by hand against `npm run dev` / `vite preview` and recorded in the checkpoint report; they are not yet committed as automated specs.

Run one file: `npx vitest run tests/components/forms.test.tsx`.

## Admin development

- Development-only **component gallery**: `http://127.0.0.1:5173/#/admin/_components` (live specimens of every shared component, including uploads against the local backend). It is removed from production builds.
- Design system and component contracts: `docs/cms/admin-design-system.md`.
- Architecture decisions and their status: `docs/cms/decisions.md`.
- Backend outage behaviour: stop the API (`docker stop supabase_rest_portfolio-cms`) and reload the admin — you stay signed in and get a "Cannot reach the CMS backend" screen with *Try again*; `docker start supabase_rest_portfolio-cms` recovers it without signing in again.
- Dashboard data comes from one function, `public.admin_dashboard()` (admin-only); it reads counts, module publish status and the audit log.

## Troubleshooting
- **`vite` returns 500 for `Skill.jsx`/`Project.jsx`** when started from Git Bash: its working directory has a lowercase drive letter (`e:`), which breaks Vite's `new URL('/src/…', import.meta.url)` handling. Start dev from PowerShell / cmd.
- **`npm run x -- --flag` loses `--flag` in PowerShell** — hence dedicated scripts such as `admin:provision:local`.
- **"Email logins are disabled"** → `[auth.email] enable_signup` was set to `false`.
- **Stack unhealthy after Docker restart** → `npm run db:stop; npm run db:start`.
- Never create a git worktree with a junction to `node_modules` and then `git worktree remove` it — it deletes the real directory (recover with `npm ci`).

## Content workflow (final CMS)

- **Admin menu:** Profile & About · Skills · Experience · Projects · Education & Certificates · Resume · Contact & Social Links. Everything else from the original plan (SEO, settings, media library, AI module) was intentionally dropped.
- **Edit → save → Publish.** Saving writes to the working tables; the **Publish** button (top bar) copies the images/PDFs that content uses to the public bucket (`media_pending_publish()`), then freezes a snapshot of all sections (`publish_content`). Nothing reaches the website before Publish.
- **Public site:** `src/cms/public/` fetches `get_published_site()` at runtime (one request, anon key, plain `fetch`), so a publish shows up on the next page load with no rebuild. Last payload is cached in `localStorage`; with no backend configured or reachable the built-in content from `src/constants` is shown.
- **Migrate the built-in content** (once, idempotent, never deletes): `$env:ADMIN_EMAIL=…; $env:ADMIN_PASSWORD=…; npm run content:seed`. Re-running does nothing once content exists.
- **Tests wipe local content** (`npm test` resets the content tables of the local database). Re-run `npm run content:seed` afterwards.
- **Production:** apply migrations (`supabase link` + `supabase db push`), set the hosted Auth config (signup off, redirect URLs, password length), provision the admin (`npm run admin:provision` with production env vars set in the shell), run the seed script with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and build the site with `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (public values only) available to the build.
