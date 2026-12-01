# Admin design system

Scope: the CMS admin only (`src/admin/**`). It is a separate, lazy-loaded bundle with its own stylesheet; the public portfolio's styles are untouched (see *Style isolation*).

Direction: compact, neutral, one accent. Reference points: Linear / Vercel dashboards. No gradients, no glass, no illustrations, no decorative charts, small radii, dense but readable (13–14 px base).

## 1. Tokens (`src/admin/admin.css`, Tailwind v4 `@theme`)

| Token | Value | Use |
|---|---|---|
| Neutrals | Tailwind `zinc` 50–900 | surfaces, borders, text |
| `accent` / `accent-hover` / `accent-soft` / `accent-ring` | `#4f46e5` / `#4338ca` / `#eef2ff` / `#c7d2fe` | primary action, active nav, focus, selection (the **only** brand colour) |
| `ok` · `warn` · `danger` (+ `-soft`) | `#15803d` · `#a16207` · `#b91c1c` | status text on soft backgrounds |
| Radius | 4 / 6 / 8 px (`sm` / `md` / `lg`) | fields+buttons 6, surfaces 8 |
| Font | Inter (already loaded by the site), system fallback | 13 px controls, 14 px body, `text-lg` page title |
| Focus | 2 px `accent` outline, 2 px offset, `:focus-visible` only | every interactive element |
| Motion | 120–160 ms fade/pop/slide; disabled under `prefers-reduced-motion` | dialogs, menus, drawer |

Contrast: body/secondary text uses zinc-900/700/600 (≥ 7:1 on white); the accent on white is ≈ 6.3:1. The status colours were chosen to clear 4.5:1 on their soft fills, but the authoritative check is axe-core's *computed* colour-contrast on the rendered pages, which reports 0 violations and 0 "needs review" on every audited view (see the checkpoint report).

Light theme only (the public site has a dark mode; the admin intentionally does not, to keep the system small).

## 2. Layout

```
┌ Sidebar 240px (56px collapsed) ┬ Header 48px: toggle · breadcrumb ······ View portfolio · account ┐
│ Overview / Content / Assets /  ├────────────────────────────────────────────────────────────────┤
│ Website / System               │ <main id="admin-main"> max-w-6xl, px-4/6, py-5                  │
│ ········· View portfolio       │   PageHeader (h1, description, actions) → content               │
└────────────────────────────────┴────────────────────────────────────────────────────────────────┘
```

- ≥ 1024 px: docked sidebar, collapsible (preference persisted in `localStorage["cms-sidebar-collapsed"]`, shared across tabs).
- < 1024 px: the sidebar becomes a modal drawer (Radix Dialog: focus trap, Escape, scroll lock, closes after navigation).
- Header is sticky. One scroll container (the page); tables scroll horizontally in their own focusable region only when needed.
- Route changes: document title updated, focus moved to `<main>`; a "Skip to content" link is the first tab stop.
- Navigation is data-driven: `src/admin/navigation.ts` (groups, items, `implemented` flag, description, planned checkpoint). The sidebar, breadcrumbs, route scaffolding, dashboard quick actions and tests all read it.

## 3. Component catalogue

All components are in `src/admin/ui` (foundation) and `src/admin/cms` (CMS patterns). Foundation components wrap **Radix UI** primitives (accessibility behaviour is not re-implemented); toasts use **sonner**; drag-and-drop uses **dnd-kit**.

### Foundation (`ui/`)
| Component | Notes |
|---|---|
| `Button` | variants `primary` `secondary` `ghost` `danger`; sizes `sm` `md` `icon`; `loading` (spinner + `aria-busy` + disabled); `asChild` for links |
| `Input`, `Textarea` | share one field style; `aria-invalid` styles the error state |
| `Select` | Radix Select; always controlled (`""` = placeholder); option values must be non-empty |
| `Checkbox`, `Switch` | Radix; checkbox supports `indeterminate` |
| `Badge` | tones `neutral accent ok warn danger` |
| `Card`, `CardHeader`, `CardBody` | flat bordered surface; use sparingly |
| `Dialog`, `DialogContent` | title required; description wired to `aria-describedby`; `onCloseAutoFocus` |
| `DropdownMenu*` | Radix menu; items accept `icon`, `danger` |
| `Tooltip` | hover **and** focus; never the only place for essential info |
| `Tabs*`, `Separator`, `Skeleton` | |
| `Toaster` + `notify.success/error/info` | mount `<Toaster/>` once (done in `AdminApp`) |
| `useReturnFocus` | returns focus to the opener for externally controlled dialogs |

### CMS patterns (`cms/`)
| Component | Contract |
|---|---|
| `PageHeader` | the only `<h1>`; `title`, `description`, `actions` |
| `Breadcrumb` | `items: {label, to?}[]`; last item is `aria-current="page"` |
| `StatusBadge` | `draft published archived visible hidden changes unpublished empty` — always text, never colour alone |
| `EmptyState`, `ErrorState`, `LoadingSkeleton` | `headingLevel` 2 (default) or 3 when nested under an `<h2>`; error is `role="alert"` with retry; skeleton is `role="status"` |
| `DataTable<T>` | see §4 |
| `SearchInput`, `FilterDropdown`, `TableToolbar`, `Pagination` | controlled, server- or client-side |
| `useClientTable` | search (case/diacritic-insensitive), filters, sort (nulls last both ways), pagination for small datasets |
| `Form`, `FormField`, `FormSection`, `FormActions`, `useZodForm`, `FormSubmitError` | see §5 |
| `UnsavedChangesGuard` | in-app navigation (router blocker) + `beforeunload` |
| `ConfirmDialog`, `DeleteConfirmDialog` | async `onConfirm`; stays open with progress and shows the error if it fails; double-click safe |
| `PublishControls` | draft → published → archived state machine; confirmations for unpublish/archive; handlers supplied by the module |
| `SortableList<T>` | pointer + keyboard ordering with screen-reader announcements; optimistic with rollback on failure |
| `ImageUploader`, `FileUploader`, `Dropzone` | see §6 |
| `MediaPicker` | server-side search / type filter / pagination, one batched signed-URL request per page |

## 4. DataTable

Presentation-only and generic: it never fetches, sorts or filters on its own.

- `columns: Column<T>[]` — `id`, `header`, `cell(row)`, `sortable`, `sortValue` (client sorting), `align`, `hideBelow` (`sm|md|lg`), `className`.
- Controlled state: `sort` / `onSortChange` (asc → desc → none, `aria-sort`), `selectable` / `selectedIds` / `onSelectionChange` (tri-state select-all for the visible page), `pagination`, `rowActions(row)`, `bulkActions(ids)`.
- States: `loading`/`data === undefined` (skeleton rows + `role=status`), `error` + `onRetry`, empty (custom `emptyState`).
- Accessibility: required `caption`; the scroll region is focusable and labelled; ArrowUp/ArrowDown move to the same control in the adjacent row.
- Server-side modules pass one page of rows plus `total`; small lists use `useClientTable`.

## 5. Forms

```tsx
const form = useZodForm(schema, defaults);          // RHF + Zod, validates on blur then change
<Form form={form} onSubmit={async (values) => { … throw new FormSubmitError("Could not save", { slug: "In use" }) }}>
  <FormSection title="General">
    <FormField name="title" label="Title" required description="Shown in lists.">
      {(f) => <Input {...f.inputProps} />}
    </FormField>
  </FormSection>
  <FormActions />        {/* Save (enabled only when dirty) · Reset · "Unsaved changes" */}
</Form>
```

- Label, hint and error are linked (`aria-describedby`, `aria-invalid`, `aria-required`); errors are `role="alert"`; the first invalid field receives focus on a failed submit.
- Duplicate submissions are ignored (in-flight guard + disabled fields); a successful save becomes the new baseline (not dirty); Reset restores the baseline and clears errors and the form banner.
- Server errors: throw `FormSubmitError(message, fieldErrors?)` — mapped onto fields and a form-level message.
- Unsaved changes: the guard needs a **data router** (`createHashRouter`, as used). *Known limitation:* typing a new URL hash directly into the address bar is a POP navigation React Router cannot block; reload/close is still covered by `beforeunload`.

## 6. Media upload foundation (`src/cms/media`)

- Pipeline: `validateFile` → upload to **`media-private`** under `<uuid>.<ext>` → insert `media_assets` row → on failure remove the object (no orphans). Nothing is public until a later explicit publish step copies it to `media-public`.
- Validation (client; the DB and bucket enforce the same): ≤ 5 MiB; PNG / JPEG / WebP / PDF only; extension, declared MIME **and magic bytes** must agree; **SVG/HTML/XML rejected** even when renamed.
- Progress via XHR in browsers (fetch transport in Node); cancelable; one upload at a time per control.
- Previews use short-lived signed URLs (admins only). `removeMedia` deletes the row first, so the database refuses when the file is still referenced.
- The full Media Library module (replace, alt text editing, bulk delete, publish copy) is Checkpoint 05.

## 7. Authentication states

`checkAdmin()` returns `admin | not_admin | unavailable`. **An outage is never treated as "not an admin"**: the session is kept, the app shows a retryable "Cannot reach the CMS backend" screen, and recovers without re-login. Only an explicit database "no" signs the user out.

## 8. Style isolation and bundle separation

- `src/App.css` and `src/admin/admin.css` each use `@import "tailwindcss" source(none)` plus explicit `@source` paths. Without this, Tailwind v4 scans the whole repository and the admin's utilities leaked into the public stylesheet (+9.9 kB). Now each stylesheet contains only its own classes.
- `src/main.jsx` loads either the public app or the admin app as a lazy chunk. The admin component library, Radix, lucide, TanStack Query, dnd-kit and sonner never load on the public page.
- The component gallery (`#/admin/_components`) exists only in development builds; it is absent from production bundles (verified).

## 9. Adding a module (Checkpoints 04–05)

1. In `navigation.ts` set `implemented: true` for the module.
2. Add its route in `router.tsx` (lazy page) and remove it from the generated pending routes automatically (they are derived from the flag).
3. Build the page from `PageHeader`, `DataTable` / `Form`, `ConfirmDialog`, `PublishControls`, `ImageUploader` etc.; data access in `src/cms/<module>/` with TanStack Query; validation with Zod mirroring the DB constraints.
4. The dashboard quick actions and sidebar badge switch on automatically.

## 10. Accessibility checklist (enforced by tests / audits)

Keyboard operable everywhere · visible focus · labelled controls and dialogs · focus trap and focus return · `aria-current` / `aria-sort` / `aria-busy` / `aria-invalid` · status by text not colour · `prefers-reduced-motion` · Touch targets: controls are 32 px high (compact, desktop-first). That meets WCAG 2.2 AA minimum target size (24 px) but is below the 44 px recommendation; this is a deliberate density trade-off, documented as a known issue.
