import { PageHeader } from "../cms/PageHeader";
import { ResourceManager } from "../modules/ResourceManager";
import type { Resource } from "../modules/resource";
import { dateOrder, monthRange } from "../modules/helpers";

const experience: Resource = {
  noun: "experience",
  plural: "experiences",
  table: "experiences",
  fields: [
    { name: "company", label: "Company", kind: "text", required: true, max: 150 },
    { name: "position", label: "Position", kind: "text", required: true, max: 150 },
    {
      name: "employment_type",
      label: "Type",
      kind: "select",
      options: [
        { value: "full_time", label: "Full-time" },
        { value: "part_time", label: "Part-time" },
        { value: "contract", label: "Contract" },
        { value: "freelance", label: "Freelance" },
        { value: "internship", label: "Internship" },
        { value: "workshop", label: "Workshop" },
        { value: "other", label: "Other" },
      ],
    },
    { name: "location", label: "Location", kind: "text", max: 120 },
    { name: "start_date", label: "Start date", kind: "date", required: true },
    { name: "end_date", label: "End date", kind: "date", help: "Leave empty if you currently work here." },
    { name: "is_current", label: "I currently work here", kind: "switch" },
    { name: "company_url", label: "Company website", kind: "url" },
    { name: "description", label: "Description", kind: "textarea", rows: 6, max: 5000 },
  ],
  visibility: { column: "status" },
  title: (r) => `${r.position} — ${r.company}`,
  subtitle: (r) => monthRange(r.start_date, r.end_date, Boolean(r.is_current)),
  prepare: (v, existing) => ({ ...(v.is_current ? { end_date: null } : {}), ...(existing ? {} : { status: "published" }) }),
  refine: (v, ctx) => {
    if (!v.is_current && !v.end_date) ctx.addIssue({ code: "custom", path: ["end_date"], message: "Enter an end date, or switch on “I currently work here”." });
    dateOrder(v, ctx, "start_date", "end_date");
  },
  emptyText: "Add your work history. The website sorts it by date, newest first.",
};

export function ExperiencePage() {
  return (
    <>
      <PageHeader title="Experience" description="Work history shown in “My journey” on the website, sorted by date." />
      <ResourceManager resource={experience} />
    </>
  );
}
