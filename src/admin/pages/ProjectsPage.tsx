import { PageHeader } from "../cms/PageHeader";
import { ResourceManager } from "../modules/ResourceManager";
import type { Resource } from "../modules/resource";
import { check, slugify, technologyIds } from "../../cms/content/db";

type Embedded = { role?: string; sort_order?: number; technologies?: { name?: string } | null };
const bySort = (a: Embedded, b: Embedded) => (a.sort_order ?? 0) - (b.sort_order ?? 0);

const projects: Resource = {
  noun: "project",
  plural: "projects",
  table: "projects",
  select: "*, project_roles(role,sort_order), project_technologies(sort_order, technologies(name))",
  mediaColumns: { image: "thumbnail_media_id" },
  fields: [
    { name: "title", label: "Title", kind: "text", required: true, max: 200 },
    { name: "short_description", label: "Description", kind: "textarea", rows: 5, max: 1000 },
    { name: "image", label: "Image", kind: "image", help: "Shown on the project card (16:9 works best)." },
    { name: "live_url", label: "Project link", kind: "url", help: "Where the “View project” buttons go." },
    { name: "roles", label: "Roles", kind: "tags", placeholder: "e.g. Frontend Developer" },
    { name: "technologies", label: "Technologies", kind: "tags", placeholder: "e.g. React, Node.js" },
  ],
  visibility: { column: "status", publishedAt: "published_at" },
  title: (r) => String(r.title),
  subtitle: (r) => String(r.short_description ?? "").slice(0, 90),
  fromRow: (r) => ({
    roles: [...((r.project_roles as Embedded[]) ?? [])].sort(bySort).map((x) => String(x.role)),
    technologies: [...((r.project_technologies as Embedded[]) ?? [])]
      .sort(bySort)
      .map((x) => String(x.technologies?.name ?? ""))
      .filter(Boolean),
  }),
  prepare: (v, existing) =>
    existing
      ? {}
      : {
          slug: `${slugify(String(v.title))}-${Date.now().toString(36).slice(-4)}`.slice(0, 100),
          status: "published",
          published_at: new Date().toISOString(),
        },
  saveExtra: async (client, id, v) => {
    check(await client.from("project_roles").delete().eq("project_id", id));
    const roles = [...new Set((v.roles as string[]).map((x) => x.trim()).filter(Boolean))];
    if (roles.length) check(await client.from("project_roles").insert(roles.map((role, i) => ({ project_id: id, role, sort_order: i }))));
    check(await client.from("project_technologies").delete().eq("project_id", id));
    const ids = [...new Set(await technologyIds(v.technologies as string[]))];
    if (ids.length) check(await client.from("project_technologies").insert(ids.map((technology_id, i) => ({ project_id: id, technology_id, sort_order: i }))));
  },
  emptyText: "Add your first project.",
};

export function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" description="Projects shown on the website. Drag the handle to change the order; use the switch to hide a project." />
      <ResourceManager resource={projects} />
    </>
  );
}
