import { PageHeader } from "../cms/PageHeader";
import { ResourceManager } from "../modules/ResourceManager";
import { useResourceRows, type Resource } from "../modules/resource";
import { slugify } from "../../cms/content/db";
import { SKILL_ICON_KEYS } from "../../cms/public/icons";

const categories: Resource = {
  noun: "category",
  plural: "categories",
  table: "skill_categories",
  fields: [{ name: "name", label: "Name", kind: "text", required: true, max: 80 }],
  visibility: { column: "visible" },
  title: (r) => String(r.name),
  prepare: (v, existing) => (existing ? {} : { slug: slugify(String(v.name)) }),
  emptyText: "Create a category first (for example Frontend, Backend).",
};

const skills: Resource = {
  noun: "skill",
  plural: "skills",
  table: "skills",
  select: "*, skill_categories(name)",
  mediaColumns: { icon_upload: "icon_media_id" },
  fields: [
    { name: "name", label: "Name", kind: "text", required: true, max: 80 },
    { name: "category_id", label: "Category", kind: "select", required: true },
    {
      name: "icon",
      label: "Icon",
      kind: "select",
      help: "Pick a built-in icon, or upload your own below.",
      options: SKILL_ICON_KEYS.filter((k) => !k.endsWith("-white")).map((k) => ({ value: k, label: k.replace(/-black$/, "") })),
    },
    { name: "icon_upload", label: "Custom icon (PNG, WebP or JPEG)", kind: "image", help: "Used instead of the built-in icon when set." },
  ],
  visibility: { column: "visible" },
  title: (r) => String(r.name),
  subtitle: (r) => (r.skill_categories as { name?: string } | null)?.name,
  prepare: (v, existing) => (existing ? {} : { slug: slugify(String(v.name)) }),
  useOptions: () => {
    const q = useResourceRows(categories);
    return { category_id: (q.data?.rows ?? []).map((c) => ({ value: c.id, label: String(c.name) })) };
  },
};

export function SkillsPage() {
  return (
    <>
      <PageHeader title="Skills" description="Skills shown on the website. Drag the handle to change the order." />
      <ResourceManager resource={skills} />
      <div className="mt-8">
        <ResourceManager resource={categories} heading="Categories" />
      </div>
    </>
  );
}
