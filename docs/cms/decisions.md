# CMS architecture decisions (as approved)

Status of each decision from `repository-analysis.md` §9. "Dependent features" are implemented only after the decision is recorded here.

| ID | Decision | Status | Affects |
|---|---|---|---|
| D1 | TypeScript for all new CMS code; existing JS untouched | **Approved** (CP01) | everything under `src/cms`, `src/admin`, `tests` |
| D2 | Snapshot-based publishing | **Approved** (CP01), implemented CP02 | `publish_content`, `content_snapshots` |
| D3 | Timeline → `experiences` / `education` / `awards` | **Approved** (CP01) | CP04/05 modules, CP06 migration |
| D4 | Skill categories as proposed (below); public Skills section stays a **flat grid**; categories organise the admin | **Adopted (recommendation kept)** | CP04 Skills, CP06 migration |
| D5 | GitHub Actions deployment; **not activated** | **Approved** (CP01) | CP07 |
| D6 | "Publish SEO" = manual/daily rebuild first; Edge Function + GitHub token only if later requested | **Adopted (recommendation kept)** | CP05 SEO, CP07 |
| D7 | Icon fields store a **key** from a curated registry (Font Awesome on the public site, already shipped). Lucide is used only for admin chrome | **Adopted (recommendation kept)** | CP04/05 icon pickers |
| D8 | Resumes in **Vietnamese (`vi`) and English (`en`)**; ≤ 5 MB PDF; one active resume per language (DB-enforced). Language of the existing CV is detected from the document: PDF metadata `Language: vi-VN` + Vietnamese text ⇒ **`vi`** | **Approved** (CP03) | CP05 Resume, CP06 migration |
| D9 | Positioning copy: owner supplies or approves wording; nothing auto-published; no invented achievements | **Adopted (recommendation kept)** | CP04 Profile/About/AI |
| D10 | Raster images may be converted to WebP (originals kept). **SVG:** keep existing *trusted, repo-committed* static SVG icons (Postgresql, MongoDB, Nest, Postman) as built-in assets; **CMS uploads of SVG stay disabled**. Admins pick an approved built-in icon or upload PNG/WebP/JPEG | **Approved** (CP03) | Media validation, skill icons |

## Details

### D4 — skill categories (proposal from CP01)
Frontend (HTML, CSS/SCSS, JavaScript, TypeScript, React, Next.js, React Native, Tailwind CSS) · Backend (Node.js, NestJS, REST API, Prisma ORM) · Database (PostgreSQL, MySQL, MongoDB, Redis) · DevOps & Tools (Git/GitHub, Docker, Postman) · CMS & Design (WordPress, Figma) · AI & Automation (empty until the owner adds items). Applied at migration time (CP06) after the owner reviews the list.

### D8 — languages
Two *resume* languages only (`vi`, `en`). This is **not** website i18n: the public site stays single-language. The `resumes.language` column already accepts any `xx` code; the admin UI will offer exactly `vi` and `en`.

### D10 — SVG handling in practice
- Database and bucket reject `image/svg+xml` (tests exist).
- Built-in icon registry (CP04): existing `src/assets/skills/*` files (including the 4 SVGs) are referenced by key, never uploaded.
- Uploaded icons: PNG / WebP / JPEG ≤ 5 MiB.
- Client validation (`src/cms/media/validate.ts`) rejects SVG by extension, MIME and content sniffing (`<svg`, `<?xml`) even if renamed.
