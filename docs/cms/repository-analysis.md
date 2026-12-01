# CMS Admin — Repository Analysis & Architecture (Checkpoint 01)

Status: **proposal, nothing implemented.** Analysis date: 2026-11-30. Commit analysed: `9f58146` (branch `main`).

---

## 1. Repository facts

| Item | Finding |
|---|---|
| Framework | React 18.3 + Vite 6 (SPA), `@vitejs/plugin-react` |
| Language | **JavaScript / JSX. There is no TypeScript** (no `tsconfig`, no `.ts/.tsx`, no `typescript` dependency) |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` (no config file; `@import "tailwindcss"` in `src/App.css`) + 626 lines of hand-written CSS (`App.css`) with CSS variables, light/dark via `body.dark`. `src/index.css` is empty |
| Public design language | Purple gradient (`#667eea → #764ba2`), glass cards, framer-motion reveal animations, Inter font |
| Routing | **None.** Single page; `react-scroll` `<Link>` smooth-scrolls to `#about, #skill, #project, #timeline, #contact`. The URL never changes. Only public URL is `/` |
| State/data | No server state. All content is hardcoded in `src/constants/index.js` and inside component JSX. Theme persisted in `localStorage("theme")` |
| Forms | `react-hook-form` + `@hookform/resolvers` + `zod@4` already installed and used in `Contact.jsx` |
| Icons | Font Awesome (`free-solid`, `free-brands`, `react-fontawesome`). No Lucide |
| Contact backend | **EmailJS** (`@emailjs/browser`), keys from `VITE_EMAILJS_SERVICE_ID / TEMPLATE_ID / PUBLIC_KEY`; recipient hardcoded `hodumaitran.work@gmail.com`. `.env*` is git-ignored |
| Build / deploy | `npm run deploy` = `vite build` + `gh-pages -d dist` → pushes to **`gh-pages` branch** (exists on origin). No `.github/` directory, no Actions workflow, no `CNAME`, no `404.html` |
| Vite `base` | `"/"` (user site `hodumaitran.github.io`; last commit "migrate portfolio to root domain") |
| Lint | ESLint 9 flat config (JS/JSX). No `lint` of types, **no test framework** |
| SEO | Static tags in `index.html` only (title, description, keywords, author, basic OG/Twitter). `lang="vi"`. No `og:image`, `og:url`, canonical, `robots.txt`, `sitemap.xml`, JSON-LD. Favicon = default `vite.svg` |
| Assets | `src/assets/` bundled by Vite (hashed filenames): 17 project PNGs (**19 MB**, up to 2.7 MB each), 29 skill icons, 3 avatars, 1 CV PDF (768 KB) |

### Things to know about the existing code

1. **Production `index.html` is not the whole app** — it is a shell; every section lives in React components. Nothing was read from a compiled bundle; all findings come from `src/`.
2. **Positioning is inconsistent today**: Hero h2 = "Software Developer"; About + `index.html` + avatar `alt` = "Frontend Developer"; Hero text ends "mục tiêu trở thành Fullstack Developer", though the Timeline already lists a Software Engineer role with Next.js/NestJS/PostgreSQL. There is **no AI/Automation content** on the public site except two AI-flavoured items (Pharmartist project, AI Engineer Intern, GenAI Hackathon). The CMS will make the wording editable; **the new wording itself is the owner's to supply** (I will not invent it).
3. **Hardcoded content outside `constants/`**: social links are duplicated in `Information.jsx`, `Contact.jsx`, `Footer.jsx`; email is duplicated in `Information.jsx`, `Contact.jsx` (twice incl. EmailJS `to_email`); location "Việt Nam"; About stats (`2+`, `15+`, `3.82`); About 3 paragraphs with inline bold spans; all section titles and nav labels (Vietnamese).
4. **Data-quality issues found in existing content** (migrate as-is, report, do not silently "fix"):
   - Projects `13.png`, `14.png`, `15.png` descriptions are Vietnamese **without diacritics** ("thuong hieu Viet…").
   - Tech-name casing is inconsistent (`typeScript`, `javaScript`, `ReactJs`, `NodeJs`, `Tailwind` vs `Tailwind CSS`) → needs a normalised `technologies` table; mapping proposed in §3.
   - `ProjectData[]` has a commented-out 16th project (`16.png`, empty link) and `5.png` is an unused image; `16.png` is only referenced by the comment.
   - `skills[]` ids skip 9, 15, 19 (removed items). `React Native` reuses `react.png`. Next.js and Git/GitHub have a separate dark-mode image.
   - Projects have **no slug, category, status, dates or stable id**; `key={index}` is used.
   - Timeline "Golden Bee" content embeds a URL inside prose.
   - `Navbar` has a no-op ternary (`isMenuOpen ? faBars : faBars`) — pre-existing, left alone.
   - Hero "2+ năm kinh nghiệm" and About stat "2+" are static text, not derived from dates.
5. Design: public page's **gradient/glass aesthetic must not be copied into the admin** (requirement §6 forbids it). Admin will use its own scoped styles.

---

## 2. Content mapping

`Current source` paths are relative to `src/`.

| # | Section (public) | Component | Current data source | Existing fields | Proposed table(s) | Required CMS function | Migration strategy |
|---|---|---|---|---|---|---|---|
| 1 | Header/Nav | `components/Navbar.jsx` | `NAV_ITEMS` const; brand text "Portfolio" | id, label | `site_sections` (nav_label, anchor_id, visible, sort_order), `site_settings` (site_name, logo) | Edit labels, reorder, hide sections | Seed 5 rows keeping anchors `about, skill, project, timeline, contact`; hero has no nav item |
| 2 | Hero | `components/Information.jsx` | JSX literals | name, title "Software Developer", intro paragraph, location, email, CV link, 3 socials, avatar | `profiles` (+ `social_links`, `resumes`, `media_assets`) | Edit all, avatar upload, CTA, availability | Seed one profile row; avatar → media; CV → resumes |
| 3 | About | `components/About.jsx` | `HIGHLIGHTS` const + JSX paragraphs | heading, 3 paragraphs (with bold keywords), image, 3 stats (value,label) | `about_sections`, `achievements` | Edit heading/bio/stats/image, stat order+visibility | Seed paragraphs as a **restricted rich-text** (bold/paragraph only); stats → `achievements`. Stat "15+ projects" stays as typed text (not auto-derived) to preserve content |
| 4 | Skills | `components/Skill.jsx` | `skills[]` in `constants/index.js` | id, name, image, darkImage | `skill_categories`, `skills` (+ light/dark icon media) | Category + skill CRUD, drag order, visibility, bulk | 21 skills. **Existing UI has no categories** (flat grid). Categories are new data → see Decision D4 |
| 5 | Projects | `components/Project.jsx` | `ProjectData[]` | image, title, role[], link, descript, technology[] | `projects`, `project_categories`, `technologies`, `project_technologies`, `project_media`, `project_roles` | Full CRUD, draft/publish, duplicate, archive | 15 live projects; role[]→roles, technology[]→normalised join, `link`→`live_url`; slug generated from title; status=`published`; order = array order; `5.png`/`16.png` imported to media library only |
| 6 | Journey / Timeline | `components/Timeline.jsx` | `timelineData[]` | index, title, content, icon, time (free text e.g. "03/2026 - Present") | `experiences`, `education`, + awards (see D3) | Date-validated CRUD | 7 mixed entries must be split by type — see D3. `time` strings parsed to `start_date/end_date/is_current` (month precision); unparsable → reported |
| 7 | Contact | `components/Contact.jsx` | JSX + zod schema + EmailJS | email, form (name, phone, email, message), 3 socials, thank-you text | `profiles.contact_email`, `social_links`, `site_settings` | Edit email/socials; **form behaviour unchanged** | Form stays on EmailJS. `to_email` read from settings instead of literal. No new email service |
| 8 | Footer | `components/Footer.jsx` | JSX | brand, copyright, 3 socials, "Made with ♥ using React & Tailwind" | `site_settings` (footer_text, copyright_holder), `social_links` | Edit footer/copyright | Seed text verbatim; year stays computed |
| 9 | Theme | `Toggle.jsx`, `ThemeContext.js`, `App.jsx` | `localStorage("theme")`, default dark | darkMode | `site_settings.default_theme` | Choose default theme only | Visitor choice stays in localStorage (UI preference, not content) |
| 10 | SEO | `index.html` | static tags | title, description, keywords, author, og:*, twitter:* | `seo_settings`, `seo_pages` | Edit all + generate files | Seed from current tags; add missing og:image/canonical only when owner supplies values |
| 11 | CV | `Information.jsx` → `assets/file/CV_HoDuMaiTran.pdf` | Vite asset import | one PDF, download name | `resumes` | Upload/replace/versions | Upload existing PDF as v1, language `vi` (**language unverified — confirm**), active |
| 12 | AI & Automation | *(does not exist)* | — | — | `ai_capabilities` | New module **and** new public section | Starts **empty**; no invented content. Public section hidden until ≥1 published item |
| 13 | Certificates | *(does not exist)* | — | — | `certificates` | CRUD | Empty; nothing to migrate (hackathon award handled in D3) |

---

## 3. Migration details

### Technology normalisation (projects)
Case-insensitive grouping, then map to a canonical name; **each mapping is listed in the migration report for owner review**.

`typeScript→TypeScript`, `javaScript→JavaScript`, `ReactJs→React`, `NodeJs→Node.js`, `Tailwind→Tailwind CSS`, `Wordpress→WordPress`, `Theme tự build`/`SEO Content`/`SEO Technical`/`E-commerce`/`Online Payment`/`PayOS`/`Paypal` kept verbatim (not normalised to a different concept). `technologies` links optionally to `skills` (nullable FK) so a technology chip can reuse a skill icon without forcing it.

### Idempotency
Seed script upserts on natural keys: `projects.slug`, `skills.slug`, `technologies.slug`, `skill_categories.slug`, `site_sections.key`, `media_assets.source_path` (original repo path). Re-running creates 0 duplicates. Output: counts of inserted / unchanged / skipped + warnings (e.g. un-parsable dates, missing alt text).

### Alt text
No existing alt text for project images besides the title; migration will copy `title` as alt (that is what the current UI uses), flagged "inherited".

### Rollback
1. Migration is additive; **`src/constants/index.js` and hardcoded components are kept** until Checkpoint 06 verification passes.
2. A feature flag (`VITE_CMS_SOURCE=cms|legacy`) selects the source; setting `legacy` restores today's behaviour with no data loss.
3. Before any seed: `pg_dump`/JSON export of CMS tables (when any exist). DB migrations ship with `down` scripts.
4. Legacy removal is a separate, explicitly-approved commit.

---

## 4. Architecture decisions

### 4.1 Reuse vs add

| Capability | Decision |
|---|---|
| Frontend | Keep React 18 + Vite + Tailwind v4 + framer-motion. **No Next.js.** |
| Forms/validation | **Reuse** `react-hook-form`, `zod`, `@hookform/resolvers` (already installed) |
| Backend | **Supabase** (no existing backend to reuse — EmailJS is mail-only). Postgres + Auth + Storage + RLS. No standalone server |
| Server state | Add `@tanstack/react-query` |
| Router | Add `react-router-dom` (admin only; public untouched) |
| Admin icons | Add `lucide-react` for admin chrome (per spec); FA stays for public |
| Drag & drop | Add `@dnd-kit/core` + `@dnd-kit/sortable` (accessible, small) |
| Sanitising | Add `dompurify` |
| Rich text | **No WYSIWYG editor dependency.** Fields are plain text or a restricted Markdown subset (bold, italic, lists, links), rendered then sanitised with DOMPurify. Reduces XSS surface and bundle size. Revisit if you want a visual editor |
| Tests | Add `vitest` + `@testing-library/react` (unit), Playwright (browser; MCP available here), Supabase CLI + SQL/pgTAP-style tests for RLS |
| Not added | No UI kit (shadcn/MUI), no state library, no CSS-in-JS |

Expected new runtime deps: `@supabase/supabase-js`, `react-router-dom`, `@tanstack/react-query`, `lucide-react`, `@dnd-kit/core`, `@dnd-kit/sortable`, `dompurify` (7). Dev: vitest, testing-library, playwright, typescript (if D1 = yes), supabase CLI.

### 4.2 TypeScript (Decision D1)
The spec prefers TS "if confirmed by repository analysis" — **it is not present**. Options:
- **A (recommended):** add TypeScript with `allowJs`, write all new `src/admin/**` and `src/cms/**` code as `.ts/.tsx`, leave existing public `.jsx` untouched; `npm run typecheck` = `tsc --noEmit`. Zod schemas give runtime+static types; DB types generated by `supabase gen types`.
- B: stay JS/JSX only. Smaller change, no type checking of DB contracts.

### 4.3 Routing (documented decision)
Public site has exactly one URL (`/`) and anchors are handled in JS, so nothing public depends on the path. GitHub Pages cannot rewrite `/admin/dashboard` to `index.html` (it returns its 404).

| Option | Refresh on `/admin/x` | Public URLs | Cost |
|---|---|---|---|
| **HashRouter for `/admin` only (recommended)** → `https://hodumaitran.github.io/#/admin/dashboard` | Works natively | Unchanged | None. Hash is never sent to server, no indexing of admin; Supabase password-reset links need `redirectTo` handling (hash conflicts with Supabase's own `#access_token`; handled with PKCE flow + `?code=` which is query-based) |
| BrowserRouter + `404.html` redirect hack | Works via redirect trick, flashes | Unchanged | Extra script, a 404 status code on every deep link |
| Multi-page (`/admin/index.html`) | Works for `/admin/` only | Unchanged | Sub-routes still need a router |

Logical routes in §5 of the brief are kept; physical URLs are `/#/admin/<route>`. App picks admin vs public by `location.hash.startsWith('#/admin')` and **lazy-loads the admin bundle**, so public visitors download none of the admin code. `<meta name="robots" content="noindex">` is injected in the admin shell and `robots.txt` disallows nothing sensitive (hash URLs are not crawlable anyway).

### 4.4 Draft / preview / publish model (Decision D2)
Requirement: editing a published record must not expose half-done work; publish is atomic; public must keep working if the backend is down.

**Proposed: working tables + immutable published snapshots.**

- Admin edits the normalised **working tables** (draft state). Anonymous users have **no SELECT** on them.
- `publish_content(modules text[])` — a `SECURITY DEFINER` SQL function callable only by admins — builds one JSON payload per module from rows where `status='published'/visible` and inserts it into `content_snapshots(module, version, payload jsonb, published_at, published_by, is_current)`, flipping `is_current` in the same transaction (**atomic**). It also writes a `content_revisions` row.
- Public site reads **one RPC/view** `get_published_site()` returning the current snapshots (1 request, no N+1). Anon has SELECT only on `is_current` snapshots.
- **Restore previous revision** = flip `is_current` back to an older snapshot (and optionally reload it into the working tables).
- Per-record `status` (`draft|published|archived`) + `visible` still exist so you can choose *what goes into the next snapshot*; a "pending changes" badge compares working-table `updated_at` to the current snapshot.
- Preview: admin-only route renders the public components from **working-table data** (authenticated read) with a "Preview" banner.
- Fallback: the same payload is exported to `public/content.snapshot.json` at build time (§4.6); the public site falls back to it if Supabase errors/timeouts. Free-tier Supabase projects **pause after ~7 days of inactivity**, so this fallback is a real requirement, not a nicety.

Alternative considered and rejected: `*_draft` shadow columns/rows per table — more schema and more RLS surface, harder to publish atomically across modules.

### 4.5 Media & private drafts
- Two buckets: `media-private` (all uploads land here; admin-only RLS) and `media-public` (read-all).
- Publishing copies referenced objects private → public (`storage.copy` with `destinationBucket`, run by the authenticated admin client during the publish flow before the snapshot flips). Public snapshot URLs point only to `media-public`.
- Filenames: `<uuid>.<ext>` (never user-supplied names); original name kept in `media_assets.original_name`.
- Validation in three layers: client (type/size), bucket config (`allowed_mime_types`, `file_size_limit`), DB check on `media_assets`. Images: client-side WebP re-encode (canvas) with original optional. PDFs ≤ 5 MB, images ≤ 5 MB (proposal).
- "Delete only unused": `media_assets.usage_count` derived from FK references; delete blocked by a trigger if referenced by anything in the *current snapshot*.

### 4.6 SEO on GitHub Pages
| Content | Updates when |
|---|---|
| Section text, projects, skills, experience etc. | **Immediately** after Publish (runtime fetch) |
| `<title>`, meta description, OG/Twitter, canonical, JSON-LD, `robots.txt`, `sitemap.xml`, `content.snapshot.json`, favicon | **Requires a rebuild/deploy** (crawlers don't run JS reliably) |

Plan: a GitHub Actions workflow (`.github/workflows/deploy.yml`) that on `push`, `workflow_dispatch` and a daily `schedule` (a) pulls the current published snapshot using the **anon** key, (b) runs `scripts/generate-static.mjs` to write `index.html` meta, `robots.txt`, `sitemap.xml`, JSON-LD (`Person`, `CreativeWork` per project) and `content.snapshot.json`, (c) builds and deploys with `actions/deploy-pages`. "Publish SEO" in the admin triggers `workflow_dispatch` through a **Supabase Edge Function** that holds a fine-grained GitHub token as a server-side secret (never in the bundle). Without that function, the daily schedule + manual "Run workflow" in GitHub still work.
Requires (user action): switching Pages source from "branch `gh-pages`" to "GitHub Actions" (Decision D5). `sitemap.xml` will only list `/` (single-URL site) unless per-project pages are added later — out of scope.

### 4.7 Authentication & authorisation
- Supabase Auth email+password; **"Allow new signups" disabled** in dashboard (and `signup` blocked by a before-user-created guard where available).
- `admin_users(user_id uuid pk references auth.users, created_at)`; `public.is_admin()` = `SECURITY DEFINER`, `exists(select 1 from admin_users where user_id = auth.uid())`. **Never** reads `user_metadata`/`raw_user_meta_data` (client-writable).
- Initial admin: documented one-time SQL (`insert into admin_users … where email = '<owner>'`) executed by the project owner in the Supabase SQL editor. No credentials in repo.
- RLS enabled on **every** table, including `audit_logs`, `content_revisions`, `admin_users` (admin-select only, no client writes). Policies: anon → `select` on current snapshot only; admin → all via `is_admin()`; everyone else → nothing. `service_role` key is never used client-side nor committed.
- Session: `supabase-js` persisted session + `onAuthStateChange`; expired session → redirect to login with message; route guard is UX only, DB is the enforcement.
- Password reset: `resetPasswordForEmail` + `/#/admin/reset-password` (PKCE).
- Audit: triggers write `audit_logs(actor, table, row_id, action, diff)`.

### 4.8 Import / export
JSON export built from working tables (excludes `auth.*`, `admin_users`, tokens). Import: Zod-validate → dry-run diff (insert/update/duplicate by natural key) → explicit confirm → applied via one `import_content(jsonb)` RPC in a single transaction (all-or-nothing).

---

## 5. Database schema proposal

Conventions: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (trigger), `sort_order int`, `status text check in ('draft','published','archived')` where lifecycle applies, `visible boolean` for simple sections. All tables RLS-enabled.

**Identity/system**
- `admin_users(user_id pk→auth.users, display_name)`
- `site_settings` (singleton, `check (id = true)`): site_name, logo_media_id, footer_text, copyright_holder, default_theme, default_language(`vi`), contact_email_to
- `site_sections(key unique, nav_label, title_prefix, title_highlight, anchor_id, visible, sort_order)` — keys: hero, about, skills, projects, ai_automation, timeline, contact
- `seo_settings` (singleton) + `seo_pages(page_key unique, …)`: title, description, author, canonical_url, og_title/description/image_media_id, twitter_card, favicon_media_id, robots_index, robots_follow
- `content_snapshots(module, version, payload jsonb, is_current, published_at, published_by)` — unique `(module) where is_current`
- `content_revisions(table_name, record_id, snapshot jsonb, action, actor, created_at)`
- `audit_logs(actor, table_name, record_id, action, diff jsonb, created_at)`
- `media_assets(storage_path unique, bucket, original_name, mime_type, size_bytes, width, height, alt_text, source_path unique null, is_public_copy)`

**Profile/About**
- `profiles` (singleton): full_name, display_name, headline (professional title), tagline_items text[]→ separate `profile_titles(profile_id, title, sort_order)` for multiple titles, intro, summary, avatar_media_id, cover_media_id, location, years_experience (numeric, nullable — see note), availability_status (enum), availability_message, primary/secondary CTA label+url, resume_id, contact_email, phone
- `about_sections` (singleton): heading, heading_highlight, subtitle, body_md, summary, career_objectives, highlights_md, image_media_id
- `achievements(label, value, icon, sort_order, visible)`
- `social_links(platform, icon, url, sort_order, visible, show_in_hero/contact/footer)` — URL check `^https?://|^mailto:`

**Skills**
- `skill_categories(name, slug unique, description, icon, sort_order, visible)`
- `skills(category_id→skill_categories on delete restrict, name, slug unique, icon_media_id, icon_dark_media_id, description, docs_url, featured, sort_order, visible)` — unique `(category_id, sort_order) deferrable`
- `technologies(name unique ci, slug unique, skill_id→skills null)`

**Experience / education / certificates**
- `experiences(company, company_logo_media_id, position, employment_type enum, location, start_date, end_date, is_current, company_url, description, technologies via experience_technologies, sort_order, status)` — **check** `(is_current and end_date is null) or (not is_current and end_date >= start_date)`
- `experience_items(experience_id, kind check in ('responsibility','achievement'), body, sort_order)` *(the spec's `experience_achievements`, generalised)*
- `education(institution, logo_media_id, degree, major, start_date, end_date, description, gpa text null, sort_order, visible)` + same date check
- `certificates(name, issuer, issue_date, expiration_date, credential_id, verify_url, media_id, sort_order, visible)` — check `expiration_date is null or ≥ issue_date`
- `awards` — see D3

**Projects**
- `project_categories(name, slug unique, sort_order)`
- `projects(slug unique, title, short_description, full_description, category_id, project_type, status, role_summary, client, start_date, end_date, thumbnail_media_id, cover_media_id, video_url, live_url, repo_url, demo_url, docs_url, hide_repo_link, features text[]/items, challenges, solutions, architecture, results, featured, sort_order, published_at, seo_title, seo_description, search tsvector)`
- `project_roles(project_id, role, sort_order)`, `project_technologies(project_id, technology_id, sort_order, pk both)`, `project_media(project_id, media_id, alt_text, sort_order, kind gallery)`
- `project_items(project_id, kind in ('feature','responsibility','challenge','solution','result'), body, sort_order)` instead of free arrays → repeatable, orderable
- `ai_capabilities(title, slug, category enum(agent, workflow_automation, llm_integration, prompt_engineering, context_engineering, local_llm, business_solution), description, business_problem, solution, workflow_architecture, ai_models text[], technologies via join, integrations, automation_capabilities, business_impact (nullable, **no default text**), demo_url, related_project_id→projects null, sort_order, status)` + `ai_capability_media`

**Resume**
- `resumes(title, language, version, media_id, is_active, uploaded_at)` — **partial unique index `(language) where is_active`** enforces one active per language; `activate_resume(id)` RPC swaps atomically (new active first validated, then old deactivated in same txn; old row never deleted).

Indexes: FK columns, `(status, sort_order)`, GIN on `projects.search`, unique slugs. All business rules above are DB `check`/unique/triggers; frontend Zod only mirrors them.

*Note — `years_experience`:* the site says "hơn 2 năm"/"2+". Stored as editable text/number set by the owner; not computed, to avoid asserting a figure on your behalf.

---

## 6. Security strategy summary

| Threat | Control |
|---|---|
| Anonymous write / draft read | RLS: anon has SELECT only on current snapshots + `get_published_site()`; no table grants for anon on working tables |
| Authenticated non-admin | Signups disabled; all policies require `is_admin()` |
| Role escalation via client | Admin determined by `admin_users` row only; `admin_users` has no INSERT/UPDATE policy for clients |
| XSS | No raw HTML fields; Markdown subset → DOMPurify allow-list; React escaping elsewhere; CSP meta on admin shell |
| Unsafe URLs | Zod + DB `check (url ~* '^(https?://|mailto:|tel:)')`; `javascript:`/`data:` rejected |
| Malicious upload | MIME + extension + magic-byte check client-side; bucket `allowed_mime_types` & size limit; random filenames; SVG uploads **disallowed** (script vector) except the migrated existing skill SVGs, which are reviewed |
| Secret leakage | Only `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` in bundle; `.env.example` committed; CI test greps `dist/` for `service_role`, JWT with `role":"service_role`, GitHub tokens |
| GitHub token | Only in Supabase Edge Function secret / GitHub secrets |
| Admin indexing | `noindex` meta, hash routes, lazy chunk |
| Backend outage | Static snapshot fallback; error states; no silent mock data |

Residual risks to state honestly: anon key is public by design (RLS is the only gate — so RLS tests are mandatory); the EmailJS public key is already in the bundle today (unchanged); Supabase free tier pausing; GitHub Pages cannot set HTTP security headers (CSP only via `<meta>`).

---

## 7. Test strategy (to be executed from Checkpoint 02 on)

- **DB/RLS** (Supabase CLI local stack, SQL tests): anon insert/update/delete rejected on every table; anon cannot select working tables; non-admin authed user rejected; admin allowed; draft excluded from snapshot; one active resume per language; date check constraints.
- **Unit** (Vitest): Zod schemas, URL validator, slug, filename sanitiser, import diff.
- **Browser** (Playwright): login/logout/refresh on `/#/admin/*`, CRUD flows, publish → public page reflects change, hidden section hidden, resume download, backend-down fallback (route blocked), responsive screenshots 375/768/1280, console-error assertion.
- **Build gates**: `npm run build`, `npm run lint`, `npm run typecheck`, bundle secret scan.
No result is reported PASS unless executed.

---

## 8. Roadmap

| CP | Scope | Needs from you |
|---|---|---|
| 02 | Supabase project config in repo (`supabase/` migrations, RLS, storage policies), auth plumbing, RLS tests, `.env.example`, admin provisioning doc | **A Supabase project (or approval to use local Supabase via Docker only)**; decisions D1–D6 |
| 03 | Admin shell, router, layout, UI kit components, dashboard | — |
| 04 | Profile, About, Skills, Experience, Projects, AI & Automation | AI/Automation positioning copy, skill category assignment (D4) |
| 05 | Education, Certificates, Resume, Media, Contact, SEO, Settings | — |
| 06 | Seed/migration, snapshot read layer, public integration, fallback, import/export, new AI section | Approve D3 mapping |
| 07 | Security verification, tests, perf, Actions workflow, docs | Switch Pages source (D5), GitHub token for Edge Function (D6) |

---

## 9. Decisions & open questions for the owner

| ID | Question | Recommendation |
|---|---|---|
| D1 | Add TypeScript for new code only? | **Yes** (A, §4.2) |
| D2 | Snapshot-based publish model OK? | **Yes** (§4.4) |
| D3 | Timeline has 7 mixed entries. Map: items 1,2,4 → `experiences`; items 3+7 (start/finish of FPT Polytechnic) → **one** `education` record (2022-08 → 2024-12, GPA 3.82); item 5 (Hackathon champion) and item 6 (Software Workshop) have no home in the spec's schema. Add a small `awards` table (and treat item 6 as an `experience` of type "Workshop"/project)? Public Timeline stays one chronological list built from these tables. | Yes, add `awards` |
| D4 | Skills are a flat list today. Confirm category assignment: Frontend (HTML, CSS/SCSS, JS, TS, React, Next.js, React Native, Tailwind), Backend (Node.js, NestJS, REST API, Prisma), Database (PostgreSQL, MySQL, MongoDB, Redis), DevOps & Tools (Git/GitHub, Docker, Postman), CMS & Design (WordPress, Figma). "AI & Automation" starts empty. Public Skills UI: keep the flat grid (categories only used for admin organisation) or show category groups? | Keep flat grid initially; group later if desired |
| D5 | OK to move deployment to GitHub Actions + Pages (needed for rebuild-on-publish)? Requires changing the Pages source in repo settings. Current `gh-pages` branch flow remains available until then. | Yes |
| D6 | Want "Publish SEO" button in admin (needs Edge Function + fine-grained GitHub token), or manual/daily rebuild only? | Edge Function, optional; ship manual first |
| D7 | Admin icon fields: store a key resolved to Font Awesome (already shipped to public) rather than Lucide? Lucide used only for admin chrome | Yes |
| D8 | CV language (`vi`/`en`) — which is the existing PDF? Max sizes 5 MB OK? | Needs your answer |
| D9 | Positioning copy (Full-Stack, AI Agents & Automation, Prompt & Context Engineering, Web & Mobile) — you supply wording or approve my drafts later? | I draft, you approve; nothing is auto-published |
| D10 | Convert 19 MB of project PNGs to WebP during migration (originals kept in repo)? | Yes |

---

## 10. Blockers / risks

1. **No Supabase project exists / no credentials.** Checkpoint 02 cannot be verified end-to-end without one. Per instructions I have not requested any; local-only (Supabase CLI + Docker) is possible if Docker is installed (not yet checked).
2. Spec says "do not modify compiled bundles" — complied; nothing in `dist`/`gh-pages` touched.
3. No tests exist today; regression safety for the public site will rely on Playwright screenshots captured **before** integration (baseline to be taken in CP06 prep).
