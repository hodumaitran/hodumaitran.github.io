import { useMemo, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Switch } from "../ui/Toggles";
import { Dialog, DialogContent } from "../ui/Dialog";
import { notify } from "../ui/toast";
import { EmptyState, ErrorState, LoadingSkeleton } from "../cms/States";
import { DeleteConfirmDialog } from "../cms/ConfirmDialog";
import { SortableList } from "../cms/SortableList";
import { Form, FormActions, FormSection } from "../cms/forms/Form";
import { useZodForm } from "../cms/forms/useZodForm";
import { FieldControl } from "./fields";
import { buildSchema, toDbRow, toFormValues, type Row, type Values } from "./schema";
import { table, useInvalidate, useResourceRows, type DbRow, type Resource } from "./resource";
import { check, db } from "../../cms/content/db";
import type { MediaAsset } from "../../cms/media/upload";

/* ------------------------------------------------------------- form */
function EditForm({ r, row, rows, media, onDone, onCancel }: { r: Resource; row: DbRow | null; rows: DbRow[]; media: Map<string, MediaAsset>; onDone: () => void; onCancel: () => void }) {
  const invalidate = useInvalidate(r);
  const options = r.useOptions?.() ?? {};
  const mediaColumns = r.mediaColumns ?? {};
  const schema = useMemo(() => buildSchema(r.fields, r.refine), [r]);
  const initial = useMemo(
    () => ({ ...toFormValues(r.fields, row, media, mediaColumns, r.defaults ?? {}), ...(row && r.fromRow ? r.fromRow(row) : {}) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const form = useZodForm(schema, initial);

  const save = async (values: Values) => {
    const client = db();
    const payload: Row = { ...toDbRow(r.fields, values, mediaColumns), ...(r.prepare?.(values, row) ?? {}) };
    let id = row?.id;
    if (row) {
      check(await table(r.table).update(payload as never).eq("id", row.id));
    } else {
      const next = rows.reduce((m, x) => Math.max(m, (x.sort_order ?? -1) + 1), 0);
      const withOrder = r.order && r.order !== "sort_order" ? payload : { ...payload, sort_order: next };
      id = check(await table(r.table).insert(withOrder as never).select("id").single()).id;
    }
    if (r.saveExtra && id) await r.saveExtra(client, id, values);
    await invalidate();
    notify.success(row ? `${cap(r.noun)} saved` : `${cap(r.noun)} added`);
    onDone();
  };

  return (
    <Form form={form} onSubmit={save} guardNavigation={false}>
      <FormSection title="Details" columns={r.formColumns ?? 2}>
        {r.fields.map((f) => (
          <FieldControl key={f.name} f={f} options={options[f.name]} />
        ))}
      </FormSection>
      <FormActions submitLabel={row ? "Save" : `Add ${r.noun}`} onCancel={onCancel} />
    </Form>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------- list */
export function ResourceManager({ resource: r, heading }: { resource: Resource; heading?: ReactNode }) {
  const q = useResourceRows(r);
  const invalidate = useInvalidate(r);
  const [editing, setEditing] = useState<DbRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DbRow | null>(null);
  const rows = q.data?.rows ?? [];
  const sortable = (r.order ?? "sort_order") === "sort_order";

  const reorder = useMutation({
    mutationFn: async (next: DbRow[]) => {
      await Promise.all(next.map((x, i) => (x.sort_order === i ? null : table(r.table).update({ sort_order: i } as never).eq("id", x.id).then((res) => check(res)))));
    },
    onSettled: () => void invalidate(),
    onError: (e) => notify.error((e as Error).message),
  });

  const setVisible = useMutation({
    mutationFn: async ({ row, on }: { row: DbRow; on: boolean }) => {
      const v = r.visibility!;
      const patch: Row = v.column === "visible" ? { visible: on } : { status: on ? "published" : "draft" };
      if (v.column === "status" && v.publishedAt && on && !row[v.publishedAt]) patch[v.publishedAt] = new Date().toISOString();
      check(await table(r.table).update(patch as never).eq("id", row.id));
    },
    onSuccess: () => void invalidate(),
    onError: (e) => notify.error((e as Error).message),
  });

  const isOn = (row: DbRow) => (r.visibility?.column === "visible" ? Boolean(row.visible) : row.status === "published");

  const renderRow = (row: DbRow, handle?: ReactNode) => (
    <div className="flex items-center gap-2 px-3 py-2.5">
      {handle}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-zinc-900">{r.title(row)}</p>
        {r.subtitle?.(row) && <p className="truncate text-xs text-zinc-600">{r.subtitle(row)}</p>}
      </div>
      {r.visibility && (
        <label className="flex items-center gap-2 text-xs text-zinc-700">
          <Switch checked={isOn(row)} onCheckedChange={(on) => setVisible.mutate({ row, on })} aria-label={`Show “${r.title(row)}” on the website`} />
          <span className="hidden w-14 sm:inline">{isOn(row) ? "Shown" : <Badge>Hidden</Badge>}</span>
        </label>
      )}
      <Button size="sm" onClick={() => setEditing(row)} aria-label={`Edit ${r.title(row)}`}>
        <Pencil aria-hidden className="h-3.5 w-3.5" /> <span className="max-sm:sr-only">Edit</span>
      </Button>
      <Button size="sm" variant="danger" onClick={() => setDeleting(row)} aria-label={`Delete ${r.title(row)}`}>
        <Trash2 aria-hidden className="h-3.5 w-3.5" />
      </Button>
    </div>
  );

  return (
    <section aria-label={cap(r.plural)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-zinc-900">{heading ?? cap(r.plural)}</div>
        <Button variant="primary" size="sm" onClick={() => setEditing("new")}>
          <Plus aria-hidden className="h-3.5 w-3.5" /> Add {r.noun}
        </Button>
      </div>

      {q.isLoading && <LoadingSkeleton variant="lines" rows={4} label={`Loading ${r.plural}`} />}
      {q.isError && <ErrorState title={`Could not load ${r.plural}`} message={(q.error as Error).message} onRetry={() => void q.refetch()} />}
      {q.data && rows.length === 0 && (
        <Card>
          <EmptyState headingLevel={3} title={`No ${r.plural} yet`} description={r.emptyText ?? `Add your first ${r.noun}.`} />
        </Card>
      )}
      {rows.length > 0 &&
        (sortable ? (
          <SortableList
            items={rows}
            getId={(x) => x.id}
            getLabel={(x) => r.title(x)}
            label={`${cap(r.plural)} (drag to reorder)`}
            onReorder={(next) => reorder.mutateAsync(next)}
            renderItem={(row, { handle }) => renderRow(row, handle)}
          />
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {rows.map((row) => (
              <li key={row.id} className="rounded-md border border-zinc-200 bg-white">
                {renderRow(row)}
              </li>
            ))}
          </ul>
        ))}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? `Add ${r.noun}` : `Edit ${r.noun}`}
            description="Changes are saved to your drafts. Use “Publish” in the top bar to put them on the website."
            className="max-w-2xl"
          >
            <EditForm
              r={r}
              row={editing === "new" ? null : editing}
              rows={rows}
              media={q.data?.media ?? new Map()}
              onDone={() => setEditing(null)}
              onCancel={() => setEditing(null)}
            />
          </DialogContent>
        )}
      </Dialog>

      {deleting && (
        <DeleteConfirmDialog
          itemLabel={r.title(deleting)}
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          onConfirm={async () => {
            try {
              check(await table(r.table).delete().eq("id", deleting.id));
              await invalidate();
              notify.success(`${cap(r.noun)} deleted`);
              setDeleting(null);
            } catch (e) {
              notify.error((e as Error).message);
              throw e;
            }
          }}
        />
      )}
    </section>
  );
}
