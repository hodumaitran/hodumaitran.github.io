# CMS Checkpoint 03 — Admin Foundation

**Result: PASS** for the approved scope, with the caveats listed under *Known issues* (none is a blocker for Checkpoint 04). Everything marked PASS below was executed; items not executed are named.

## Technical debt resolved first (Checkpoint 02 carry-over)
| Item | Outcome |
|---|---|
| Restore `react/prop-types`; fix the 9 lint errors | Rule restored **everywhere** (JS and TS). Fixed with real `PropTypes` in `Contact.jsx` (`FormField`) and `Navbar.jsx` (`NavLink`). No rule is disabled. `npm run lint` → 0 errors, 0 warnings |
| Public behaviour preserved | Verified in browser (dev and production build): 5 anchors, 15 projects, 21 skills, 7 timeline items, 0 broken images, no `noindex`, 0 console errors |
| Auth config / disabled registration | Re-verified: `tests/auth` (sign-up rejected and no user created; anonymous sign-ins disabled; 12-char policy) all pass |
| Re-run security + integration tests | All 118 pre-existing tests pass (see results) |
| New tables | **None.** One function (`admin_dashboard`) was added (justification below) |
| Decisions | D4, D6, D7, D8, D9, D10 written to `docs/cms/decisions.md` |

**D8 evidence (resume language):** the existing CV (`src/assets/file/CV_HoDuMaiTran.pdf`, 2 pages) was read with `pdfjs-dist`: PDF metadata `Language = vi-VN` and 275 Vietnamese-diacritic characters in its text ⇒ it is the **`vi`** resume. English resume to be uploaded later. *Observation (not changed):* the CV's printed portfolio link is `https://hodumaitran.github.io/Portfolio/`, an old path; the site now lives at the root.

## Implementation summary
- **Admin shell:** persistent layout; docked/collapsible sidebar (240 px / 56 px, preference persisted), mobile drawer, sticky header with sidebar toggle, breadcrumb, View Portfolio, account dropdown (Account / Sign out), skip link, focus management on navigation. Navigation structure exactly as specified, driven by one registry.
- **Routing:** HashRouter strategy kept (now a *data* router, required for the unsaved-changes blocker). Lazy pages, protected nested routes, admin error boundary + route `errorElement`, admin 404, `/admin` → dashboard, login redirect when signed in.
- **Dashboard (real data):** totals (projects / published / draft / archived, skills, experiences, certificates + awards), content-overview status for 8 modules, 5 quick actions (unavailable ones clearly marked "Not available yet · Checkpoint 04/05"), recent activity from the audit log (content type, action, record name when available, time, administrator), loading / error / empty states, last-change time in the subtitle.
- **Component library:** 15 foundation components + 22 CMS components (list and contracts in `docs/cms/admin-design-system.md`), built on Radix UI (accessibility behaviour), sonner (toasts) and dnd-kit (ordering).
- **DataTable + `useClientTable`**, **form architecture** (RHF + Zod: dirty state, reset, server errors, duplicate-submit protection, unsaved-changes guard), **media upload foundation** (validation, private upload, rollback, previews, picker).
- **Module scaffolding:** all 14 unfinished modules route to one honest "not implemented yet" page (no form, table, save button or sample data — enforced by a test). The only extra functional page is **Account** (real change-password form), which exercises the form system.
- **Bug found and fixed during verification (Checkpoint 02 defect):** a backend outage was treated as "not an administrator" — it **signed the user out and showed "not authorised"**. `checkAdmin()` now returns `admin | not_admin | unavailable`; outages keep the session and show a retryable screen. Covered by 5 real-backend tests + a component test + two live outage drills.
- **Public-bundle regression found and fixed:** Tailwind v4 scanned the whole repo, so the admin's classes leaked into the public stylesheet (+9.9 kB, +18%). Each stylesheet now scans only its own sources. Proven with a class-by-class comparison against the original production CSS: **0** public-used classes lost.

## Files created
```
supabase/migrations/20261130000006_admin_dashboard.sql
src/admin/   (52 files)  AdminApp, router, navigation, admin.css, layout/{AdminLayout,Sidebar,hooks},
             ui/ (Button, Input, Select, Toggles, Badge, Card, Dialog, DropdownMenu, Tooltip, Tabs, Misc, toast, …),
             cms/ (PageHeader, Breadcrumb, DataTable, TableControls, States, ConfirmDialog, PublishControls,
                   SortableList, Uploaders, MediaPicker, StatusBadge, useClientTable, forms/{Form,useZodForm,UnsavedChangesGuard}, …),
             pages/ (Dashboard, Account, ModulePending, NotFound, RouteError, ComponentsGallery[dev], Login/Forgot/Reset)
src/cms/dashboard/dashboard.ts
src/cms/media/{validate,upload,hooks,context}.ts
tests/setup/dom.ts
tests/components/{datatable,forms,feedback,layout,uploaders}.test.tsx      (91 tests)
tests/auth/admin-check.test.ts                                              (5)
tests/db/dashboard.test.ts                                                  (9)
tests/media/upload.test.ts                                                  (18)
tests/unit/media-validate.test.ts                                           (21)
docs/cms/admin-design-system.md, docs/cms/decisions.md, docs/checkpoints/cms-checkpoint-03.md
docs/checkpoints/screenshots/cp03/*.png   (19 screenshots)
```
## Files modified
| File | Change |
|---|---|
| `src/components/Contact.jsx`, `src/components/Navbar.jsx` | added `PropTypes` (public files; no behaviour change) |
| `src/App.css` | **first line only**: `@import "tailwindcss" source(none)` + 3 `@source` lines (stylesheet scoping; verified visually and by class comparison) |
| `eslint.config.js` | rule restored; TS + scripts blocks |
| `src/cms/auth/*`, `src/admin/pages/{Login,Forgot,Reset}Page.tsx`, `src/admin/components/AuthLayout.tsx` | outage-safe auth (`checkAdmin`, `unavailable` state, `retry`), restyled with the shared tokens |
| `src/cms/database.types.ts` | regenerated (`admin_dashboard`) — confirmed identical after a second regeneration |
| `supabase/migrations/20261130000003_*.sql` | **an already-accepted migration was edited** (see Database changes) |
| `vitest.config.ts`, `package.json`, lockfile, `docs/cms/local-development.md` | tests, scripts, docs |

New dependencies — runtime: `radix-ui`, `lucide-react`, `@tanstack/react-query`, `@dnd-kit/{core,sortable,utilities}`, `sonner`, `prop-types`. Dev: `jsdom`, `@testing-library/{react,user-event,jest-dom}`, `axe-core`. (All in the admin lazy chunk except `prop-types`, which the public components use.)

## Database changes (local only)
1. **New** `20261130000006_admin_dashboard.sql`: function `public.admin_dashboard()` returns one JSON document (counts, status of 8 modules, last 10 activity rows incl. actor email). *Why a function, not tables:* the dashboard needs ~15 numbers plus `auth.users` emails that clients cannot read; one admin-guarded round trip replaces 15+ requests (no N+1). `SECURITY DEFINER` + `is_admin()` check + pinned `search_path`; `anon`/non-admin get SQLSTATE `42501` (tested).
2. **Edited an accepted migration:** in `…0003_system_tables_and_rules.sql` the structural seed rows (singletons, 7 `site_sections`) now run **before** the audit triggers are created, so a fresh database starts with an empty activity log instead of 11 "Created…" entries. Safe because nothing is deployed and `db reset` replays everything; flagged here so you can object.
3. Module status uses `audit_logs` (not `updated_at`), so **deletions** also show as "Unpublished changes" (tested).

## Quality gates — actual results
| Gate | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | **PASS** (exit 0) |
| ESLint, `react/prop-types` restored | **PASS** (0 errors, 0 warnings) |
| Production build | **PASS** |
| Migrations / `db reset` replay | **PASS** (6/6, run repeatedly) |
| Regression: all 118 prior tests | **PASS** |
| Full suite `npm test` | **262 / 262 passed**, run twice consecutively on a freshly reset DB |
| Browser verification (Playwright, real local Supabase) | **PASS** — details below |
| Responsive (1920 / 1440 / 1280 / 1024 / 768 / 390) | **PASS** — 0 horizontal overflow at every width; screenshots saved |
| Accessibility audit (axe-core 4.14, WCAG 2.0/2.1 A+AA + best-practice) | **PASS** — 8 desktop views + 3 mobile states: 0 violations, 0 contrast "needs review"; one non-blocking "needs review" item (see Known issues) |
| No unexpected console errors | **PASS** on a fresh production-build session (0 errors; 1 documented warning) |
| No leaked secrets | **PASS** (`tests/security/bundle.test.ts`) |
| Public Portfolio unchanged | **PASS** (computed styles, section counts, class-coverage proof, screenshot) |

### Test suite breakdown (262)
`components/layout` 36 · `components/datatable` 15 · `components/feedback` 14 · `components/forms` 13 · `components/uploaders` 13 · `unit/media-validate` 21 · `media/upload` 18 · `db/dashboard` 9 · `auth/admin-check` 5 · *(previous 118)* `db/constraints` 41 · `db/rls-matrix` 18 · `db/publishing` 16 · `auth/auth` 14 · `db/storage` 14 · `db/schema-security` 8 · `unit/validation` 6 · `security/bundle` 1.

Defects the new tests/audits caught (all fixed): DataTable descending sort put empty values first · outage ⇒ forced sign-out (above) · missing focus return on externally-controlled dialogs (now one shared hook) · account-menu name violated "label in name" · invalid `<dl>` markup · skipped heading levels · Radix Select controlled/uncontrolled warning · stale form-error banner after Reset · loading table not announced to screen readers · public CSS leak.

### Browser verification performed (real Supabase, Chromium)
- **Dashboard:** empty database (all zeros, "No content", "No activity yet"); with data (4 projects: 2 published / 1 draft / 1 archived, 2 skills, 1 experience, 1 certificate — exactly matching what was written; activity rows show real names and `owner@portfolio.test`); module status "Unpublished changes" after an edit post-publish.
- **Shell:** sidebar collapse/expand, preference persisted across a hard reload (`localStorage` and width 56→240 px); active highlight (`aria-current`) and breadcrumbs per route; hard refresh on a nested route; account dropdown → Account; logout; unauthenticated deep link → login.
- **Mobile:** 390 px drawer opens as a modal with focus inside, navigates, closes, focus moves to content.
- **Components (dev gallery):** sort asc/desc/none; diacritic-insensitive search; filter; pagination; select-all/bulk bar; loading/empty/error + retry; row-action menu → delete confirmation → toast; form validation, server-side field error, Reset; unsaved-changes dialog (Stay keeps values); keyboard drag-and-drop with announcements; publish/unpublish/archive/restore; toasts.
- **Uploads (real Storage):** disguised SVG, real SVG, 6 MB file, fake PDF all rejected with clear messages and **no DB row/object created**; valid PNG → private object + `media_assets` row (dims, uploader recorded) + signed preview; public URLs refused (HTTP 400); picker lists it with a batched thumbnail; real PDF accepted with signed Preview; Remove deleted row and object.
- **Outage drills** (REST container stopped): while on the dashboard → error + retry, shell and stale data intact, session kept; at page load → "Cannot reach the CMS backend", session kept, **Try again** recovered with no re-login.
- **Production build:** admin login and routes work; gallery route correctly 404s; 0 console errors.

### Performance — measured
Public page = what `vite preview` actually downloads (browser resource timings); gzip level "optimal".

| | Original (pre-CMS) | CP02 end (before CP03) | **After CP03** | Δ vs CP02 |
|---|---|---|---|---|
| Public JS (raw) | 504.15 kB | 504.19 kB | **515.02 kB** | +10.83 kB (+2.1 %) |
| Public JS (gzip) | 166.37 kB | 166.39 kB | **169.27 kB** | +2.88 kB (+1.7 %) |
| Public CSS (raw / gzip) | 52.57 / 11.17 kB | 54.66 / 11.44 kB | **49.23 / 10.62 kB** | −5.43 / −0.82 kB |
| **Public JS + CSS** (raw / gzip) | 556.7 / 177.5 kB | 558.9 / 177.8 kB | **564.3 / 179.9 kB** | **+5.4 / +2.1 kB (+1.0 % / +1.2 %)** |
| Public JS requests | 1 | 3 | 4 (`index`, `App`, `zod`, `schemas`) | +1 |
| Admin-only lazy code (JS+CSS) | — | ~ 95 kB | **410.4 kB raw / 130.1 kB gzip** | loaded only at `/#/admin` |

Admin code is **not** in the public path (verified by resource timings and a test). The admin additionally reuses the shared `index`/`zod`/`schemas` chunks (≈ 241 kB raw). The public JS grew ~2 % because rollup re-split the shared Zod/React-Hook-Form code (`schemas` + `zod` = 95.5 kB vs 85.2 kB before); I have **not** investigated further (see Known issues). Dashboard: one RPC instead of ~15 requests; TanStack Query dedupes and caches (30 s stale time), cache cleared on sign-out; thumbnails use one batched signed-URL call per page.

### Screenshots (`docs/checkpoints/screenshots/cp03/`)
`01` dashboard (empty DB, 1440) · `02` dashboard with data · `03`/`04` collapsed sidebar + pending module · `05` unsaved-changes dialog · `10–15` dashboard at 1920 / 1280 / 1024 / 1024-expanded / 768 / 390 · `16` mobile drawer · `20` table selection · `21` delete confirmation · `22` form server error · `23` image uploader · `31` backend error with stale data, session kept · `32` "Cannot reach the CMS backend" at page load, session kept · `40` public projects section after the change.

## Known issues
1. **Public JS +10.8 kB raw / +2.9 kB gzip and one extra request** from chunk regrouping around Zod/RHF; net public JS+CSS is +1 % because CSS shrank. Fixable later with `manualChunks`; not done to avoid touching build config speculatively.
2. **Touch targets are 32 px** (meets WCAG 2.2 AA 24 px minimum, below the 44 px recommendation) — deliberate density trade-off; mobile layout is usable but compact.
3. **Address-bar hash edits bypass the unsaved-changes dialog** (React Router limitation for POP navigations; dev logs a warning). Reload/close are still guarded by `beforeunload`.
4. axe reports one **"needs review"** (not a violation) with the mobile drawer open: `aria-hidden-focus`, from Radix's own hidden focus-guard elements.
5. **Browser tests and axe audits were executed by hand** (Playwright MCP) and are recorded here; they are **not yet committed as repeatable e2e specs** — the committed automation is the 262 vitest tests. Component tests use a supplied auth *state*; security is proven only against the real database.
6. Activity "Record" is blank when an update changed only non-name columns (e.g. `sort_order`); raw server messages (e.g. "name resolution failed") are shown in error states.
7. Account → change password does **not** ask for the current password (Supabase `secure_password_change` is off locally); recommend enabling it on the hosted project.
8. Uploader limits: single file at a time, no client-side WebP conversion yet (D10 follow-up), no multi-file/Media Library (Checkpoint 05).
9. `npm audit` findings and the pre-existing no-op ternary in `Navbar.jsx` remain unreviewed/untouched.
10. Signed preview URLs live 1 h; no CSP yet (GitHub Pages has no headers).

## Security concerns
- Authorization remains database-enforced; the UI guard is cosmetic. **An outage can no longer sign an administrator out** (the former behaviour was a denial-of-service on admin sessions).
- Private draft media is verified unreachable publicly (HTTP 400) and un-signable by anon; uploads are validated three ways (client, bucket, DB) and rollback leaves no orphans.
- Hosted-project settings are not code: signup off, redirect allow-list, password policy, `secure_password_change`, SMTP/rate limits must be applied in the dashboard (Checkpoint 07).
- The tool classifier blocked one config edit in CP02 (documented there); nothing in CP03 was blocked.

## Blockers
None.

## Remaining tasks
Checkpoint 04 (Profile, About, Skills, Experience, Projects, AI & Automation), Checkpoint 05 (Education, Awards/Certificates, Resume, Media Library, Contact, SEO, Settings), then 06–07. Optional hardening listed in Known issues.

## Next checkpoint proposal — Checkpoint 04: Core content management
Build on this foundation in this order: **Skills** (small, proves DataTable + SortableList + bulk visibility + the icon registry from D7), **Profile & Hero** and **About** (forms, ImageUploader, titles/achievements lists), **Experience** (repeatable items, date validation), **Projects** (full listing, relational tech/media, duplicate/archive/preview, `PublishControls` → `publish_content`), then **AI & Automation**. Each module will ship with real-database tests and browser verification. **Before starting I need from you:** (a) approval of the D4 category assignment, (b) positioning copy for hero/about/AI (D9) or permission to leave fields empty, (c) whether the public Skills section should stay a flat grid. Nothing is committed, pushed or deployed.

## Not done (by instruction)
No commit, push, deploy, cloud project, production data migration, or Checkpoint 04 work. The local Docker stack is still running (`npm run db:stop` to stop it); a throwaway local admin (`owner@portfolio.test`) exists in the disposable local database only.
