import { useState } from "react";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card, CardBody, CardHeader } from "../ui/Card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/DropdownMenu";
import { Input, Textarea } from "../ui/Input";
import { Separator, Skeleton } from "../ui/Misc";
import { Select } from "../ui/Select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/Tabs";
import { Checkbox, Switch } from "../ui/Toggles";
import { notify } from "../ui/toast";
import { Tooltip } from "../ui/Tooltip";
import { ConfirmDialog, DeleteConfirmDialog } from "../cms/ConfirmDialog";
import { DataTable, type Column } from "../cms/DataTable";
import { Form, FormActions, FormField, FormSection } from "../cms/forms/Form";
import { FormSubmitError, useZodForm } from "../cms/forms/useZodForm";
import { MediaPicker } from "../cms/MediaPicker";
import { PageHeader } from "../cms/PageHeader";
import { PublishControls } from "../cms/PublishControls";
import { SortableList } from "../cms/SortableList";
import { StatusBadge, type ContentStatus } from "../cms/StatusBadge";
import { EmptyState, ErrorState, LoadingSkeleton } from "../cms/States";
import { FilterDropdown, SearchInput, TableToolbar } from "../cms/TableControls";
import { FileUploader, ImageUploader } from "../cms/Uploaders";
import { useClientTable } from "../cms/useClientTable";
import type { MediaAsset } from "../../cms/media/upload";

/**
 * DEV-ONLY (not included in production builds): live specimens of every shared
 * component. Table rows below are local demo fixtures, never stored.
 */
interface Demo {
  id: string;
  name: string;
  kind: "web" | "mobile" | "ai";
  status: ContentStatus;
  stars: number;
}

const FIXTURE: Demo[] = [
  { id: "d1", name: "Alpha site", kind: "web", status: "published", stars: 12 },
  { id: "d2", name: "Bravo app", kind: "mobile", status: "draft", stars: 3 },
  { id: "d3", name: "Charlie agent", kind: "ai", status: "published", stars: 40 },
  { id: "d4", name: "Delta portal", kind: "web", status: "archived", stars: 7 },
  { id: "d5", name: "Écho dashboard", kind: "web", status: "draft", stars: 21 },
  { id: "d6", name: "Foxtrot bot", kind: "ai", status: "draft", stars: 1 },
  { id: "d7", name: "Golf shop", kind: "web", status: "published", stars: 9 },
  { id: "d8", name: "Hotel booking", kind: "mobile", status: "published", stars: 15 },
  { id: "d9", name: "India CMS", kind: "web", status: "draft", stars: 5 },
  { id: "d10", name: "Juliet tracker", kind: "mobile", status: "archived", stars: 2 },
  { id: "d11", name: "Kilo workflow", kind: "ai", status: "published", stars: 33 },
  { id: "d12", name: "Lima notes", kind: "web", status: "draft", stars: 4 },
];

const columns: Column<Demo>[] = [
  { id: "name", header: "Name", sortable: true, sortValue: (r) => r.name, cell: (r) => <span className="font-medium">{r.name}</span> },
  { id: "kind", header: "Type", sortable: true, sortValue: (r) => r.kind, hideBelow: "sm", cell: (r) => <Badge>{r.kind}</Badge> },
  { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  { id: "stars", header: "Score", align: "right", sortable: true, sortValue: (r) => r.stars, cell: (r) => r.stars },
];

function TableDemo() {
  const [mode, setMode] = useState<"data" | "loading" | "empty" | "error">("data");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<Demo | null>(null);
  const t = useClientTable(mode === "empty" ? [] : FIXTURE, {
    columns,
    getSearchText: (r) => r.name,
    filters: { kind: (r, v) => r.kind === v, status: (r, v) => r.status === v },
    pageSize: 5,
  });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Table state">
        {(["data", "loading", "empty", "error"] as const).map((m) => (
          <Button key={m} size="sm" variant={mode === m ? "primary" : "secondary"} onClick={() => setMode(m)}>
            {m}
          </Button>
        ))}
      </div>
      <TableToolbar actions={<Button variant="primary" size="sm" onClick={() => notify.info("Demo only")}><Plus aria-hidden className="h-3.5 w-3.5" /> New</Button>}>
        <SearchInput value={t.search} onValueChange={t.setSearch} label="Search demo rows" />
        <FilterDropdown label="Type" value={t.filterValues.kind ?? ""} onValueChange={(v) => t.setFilter("kind", v)} options={[{ value: "web", label: "web" }, { value: "mobile", label: "mobile" }, { value: "ai", label: "ai" }]} />
        <FilterDropdown label="Status" value={t.filterValues.status ?? ""} onValueChange={(v) => t.setFilter("status", v)} options={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "archived", label: "Archived" }]} />
      </TableToolbar>
      <DataTable
        caption="Demo rows"
        columns={columns}
        data={mode === "loading" ? undefined : t.rows}
        loading={mode === "loading"}
        error={mode === "error" ? new Error("Demo error: the request failed") : undefined}
        onRetry={() => setMode("data")}
        getRowId={(r) => r.id}
        sort={t.sort}
        onSortChange={t.setSort}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        bulkActions={(ids) => (
          <Button size="sm" onClick={() => notify.success(`Bulk action on ${ids.length} rows`)}>
            Hide selected
          </Button>
        )}
        rowActions={(r) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" aria-label={`Actions for ${r.name}`}>
                Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => notify.info(`Edit ${r.name}`)}>Edit</DropdownMenuItem>
              <DropdownMenuItem danger icon={<Trash2 className="h-4 w-4" />} onSelect={() => setDeleting(r)}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        emptyState={<EmptyState title="No matching rows" description="Try clearing the search or filters." />}
        pagination={{ page: t.page, pageSize: t.pageSize, total: t.total, onPageChange: t.setPage, onPageSizeChange: t.setPageSize }}
      />
      <DeleteConfirmDialog
        itemLabel={deleting?.name ?? ""}
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        onConfirm={async () => {
          await new Promise((r) => setTimeout(r, 400));
          notify.success(`Deleted ${deleting?.name} (demo)`);
        }}
      />
    </div>
  );
}

const demoSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only"),
  kind: z.string().min(1, "Choose a type"),
  notes: z.string().max(200, "Keep notes under 200 characters"),
  visible: z.boolean(),
});

function FormDemo() {
  const form = useZodForm(demoSchema, { title: "", slug: "", kind: "", notes: "", visible: true });
  type V = z.infer<typeof demoSchema>;
  return (
    <Form
      form={form}
      onSubmit={async (v) => {
        await new Promise((r) => setTimeout(r, 600));
        if (v.slug === "taken") throw new FormSubmitError("Could not save", { slug: "This slug is already in use (server)" });
        notify.success("Saved (demo)");
      }}
    >
      <FormSection title="General" description="Try slug “taken” to see a server-side field error.">
        <FormField<V> name="title" label="Title" required>
          {(f) => <Input {...f.inputProps} />}
        </FormField>
        <FormField<V> name="slug" label="Slug" required description="Used in the URL.">
          {(f) => <Input {...f.inputProps} />}
        </FormField>
        <FormField<V> name="kind" label="Type" required>
          {(f) => (
            <Select
              id={f.id}
              value={f.value || undefined}
              onValueChange={f.onChange}
              invalid={f.invalid}
              aria-describedby={f.inputProps["aria-describedby"]}
              options={[{ value: "web", label: "Web" }, { value: "mobile", label: "Mobile" }, { value: "ai", label: "AI" }]}
            />
          )}
        </FormField>
        <FormField<V> name="notes" label="Notes">
          {(f) => <Textarea {...f.inputProps} />}
        </FormField>
        <FormField<V> name="visible" label="Visible on the site">
          {(f) => <Switch id={f.id} checked={Boolean(f.value)} onCheckedChange={f.onChange} aria-label="Visible on the site" />}
        </FormField>
      </FormSection>
      <FormActions />
    </Form>
  );
}

function MediaDemo() {
  const [img, setImg] = useState<MediaAsset | null>(null);
  const [pdf, setPdf] = useState<MediaAsset | null>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<MediaAsset | null>(null);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardHeader title="ImageUploader" description="Uploads to the private bucket; real backend." />
        <CardBody>
          <ImageUploader label="Cover image" value={img} onChange={setImg} allowPicker />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="FileUploader (PDF)" />
        <CardBody>
          <FileUploader label="Resume PDF" value={pdf} onChange={setPdf} />
        </CardBody>
      </Card>
      <Card className="md:col-span-2">
        <CardHeader title="MediaPicker" />
        <CardBody className="flex items-center gap-3">
          <Button onClick={() => setPicking(true)}>Open picker</Button>
          <span data-testid="picked" className="text-[13px] text-zinc-700">{picked ? `Picked: ${picked.original_name}` : "Nothing picked"}</span>
          <MediaPicker open={picking} onOpenChange={setPicking} onSelect={setPicked} />
        </CardBody>
      </Card>
    </div>
  );
}

function MiscDemo() {
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState<"draft" | "published" | "archived">("draft");
  const [changes, setChanges] = useState(false);
  const [items, setItems] = useState(["Frontend", "Backend", "Database", "DevOps"]);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardHeader title="Buttons, badges, toggles" />
        <CardBody className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary">Primary</Button>
            <Button>Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>neutral</Badge> <Badge tone="accent">accent</Badge> <Badge tone="ok">ok</Badge> <Badge tone="warn">warn</Badge> <Badge tone="danger">danger</Badge>
          </div>
          <div className="flex items-center gap-3 text-[13px]">
            <label className="flex items-center gap-2"><Checkbox aria-label="Sample checkbox" /> Checkbox</label>
            <label className="flex items-center gap-2"><Switch aria-label="Sample switch" /> Switch</label>
            <Tooltip content="Tooltip text"><Button size="sm">Hover or focus me</Button></Tooltip>
          </div>
          <Separator />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => notify.success("Saved")}>Success toast</Button>
            <Button size="sm" onClick={() => notify.error("Something failed")}>Error toast</Button>
            <Button size="sm" onClick={() => setConfirm(true)}>Confirm dialog</Button>
          </div>
          <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Publish changes?" description="This updates the live portfolio." confirmLabel="Publish" onConfirm={() => new Promise<void>((r) => setTimeout(r, 400))} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Tabs" />
        <CardBody>
          <Tabs defaultValue="a">
            <TabsList aria-label="Sample tabs">
              <TabsTrigger value="a">General</TabsTrigger>
              <TabsTrigger value="b">Media</TabsTrigger>
            </TabsList>
            <TabsContent value="a">General tab content</TabsContent>
            <TabsContent value="b">Media tab content</TabsContent>
          </Tabs>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="PublishControls" />
        <CardBody className="space-y-3">
          <PublishControls
            status={status}
            hasUnpublishedChanges={changes}
            onPublish={async () => { await new Promise((r) => setTimeout(r, 300)); setStatus("published"); setChanges(false); }}
            onUnpublish={() => setStatus("draft")}
            onArchive={() => setStatus("archived")}
            onRestore={() => setStatus("draft")}
          />
          <Button size="sm" onClick={() => setChanges(true)} disabled={status !== "published"}>Simulate edit</Button>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="SortableList" description="Drag the grip, or focus it and use Space + arrows." />
        <CardBody>
          <SortableList
            label="Skill categories"
            items={items}
            getId={(i) => i}
            onReorder={setItems}
            renderItem={(item, { handle }) => (
              <div className="flex items-center gap-2 px-2 py-1.5 text-[13px]">
                {handle}
                {item}
              </div>
            )}
          />
          <p className="mt-2 text-xs text-zinc-600" data-testid="order">Order: {items.join(", ")}</p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="States" />
        <CardBody className="space-y-4">
          <LoadingSkeleton variant="form" rows={2} label="Loading demo" />
          <Skeleton className="h-4 w-1/2" />
          <ErrorState title="Demo error" message="Example error message" onRetry={() => notify.info("Retry")} className="py-4" />
          <EmptyState title="Demo empty state" description="Nothing to show." className="py-4" />
        </CardBody>
      </Card>
    </div>
  );
}

export function ComponentsGallery() {
  return (
    <>
      <PageHeader title="Component gallery" description="Development only. Specimens of the shared admin components." />
      <Tabs defaultValue="table">
        <TabsList aria-label="Component groups">
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="form">Form</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="misc">Other</TabsTrigger>
        </TabsList>
        <TabsContent value="table"><TableDemo /></TabsContent>
        <TabsContent value="form"><Card><CardBody><FormDemo /></CardBody></Card></TabsContent>
        <TabsContent value="media"><MediaDemo /></TabsContent>
        <TabsContent value="misc"><MiscDemo /></TabsContent>
      </Tabs>
    </>
  );
}
