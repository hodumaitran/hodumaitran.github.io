import { PageHeader } from "../cms/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/Tabs";
import { ResourceManager } from "../modules/ResourceManager";
import type { Resource } from "../modules/resource";
import { dateOrder, monthRange } from "../modules/helpers";

const education: Resource = {
  noun: "education entry",
  plural: "education",
  table: "education",
  fields: [
    { name: "institution", label: "School", kind: "text", required: true, max: 200 },
    { name: "degree", label: "Title / degree", kind: "text", max: 150, help: "Shown first in the timeline." },
    { name: "major", label: "Major", kind: "text", max: 150 },
    { name: "gpa", label: "GPA", kind: "text", max: 20 },
    { name: "start_date", label: "Start date", kind: "date" },
    { name: "end_date", label: "End date", kind: "date", help: "Only one date is shown as a single month." },
    { name: "description", label: "Description", kind: "textarea", rows: 5, max: 3000 },
  ],
  visibility: { column: "visible" },
  title: (r) => [r.degree, r.institution].filter(Boolean).join(" — "),
  subtitle: (r) => monthRange(r.start_date, r.end_date, false),
  refine: (v, ctx) => dateOrder(v, ctx, "start_date", "end_date"),
};

const awards: Resource = {
  noun: "award",
  plural: "awards",
  table: "awards",
  fields: [
    { name: "title", label: "Title", kind: "text", required: true, max: 200 },
    { name: "issuer", label: "Issued by", kind: "text", max: 200 },
    { name: "awarded_on", label: "Date", kind: "date" },
    { name: "end_date", label: "End date", kind: "date" },
    { name: "description", label: "Description", kind: "textarea", rows: 5, max: 3000 },
  ],
  visibility: { column: "visible" },
  title: (r) => String(r.title),
  subtitle: (r) => monthRange(r.awarded_on, r.end_date, false),
  refine: (v, ctx) => dateOrder(v, ctx, "awarded_on", "end_date"),
};

const certificates: Resource = {
  noun: "certificate",
  plural: "certificates",
  table: "certificates",
  mediaColumns: { image: "media_id" },
  fields: [
    { name: "name", label: "Name", kind: "text", required: true, max: 200 },
    { name: "issuer", label: "Issued by", kind: "text", required: true, max: 200 },
    { name: "issue_date", label: "Issue date", kind: "date" },
    { name: "expiration_date", label: "Expiry date", kind: "date" },
    { name: "credential_id", label: "Credential ID", kind: "text", max: 150 },
    { name: "verify_url", label: "Verification link", kind: "url" },
    { name: "image", label: "Image", kind: "image" },
  ],
  visibility: { column: "visible" },
  title: (r) => String(r.name),
  subtitle: (r) => String(r.issuer ?? ""),
  refine: (v, ctx) => dateOrder(v, ctx, "issue_date", "expiration_date"),
};

export function EducationPage() {
  return (
    <>
      <PageHeader title="Education & Certificates" description="Education, awards and certificates appear together in “My journey”, sorted by date." />
      <Tabs defaultValue="education">
        <TabsList aria-label="Section">
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="awards">Awards</TabsTrigger>
          <TabsTrigger value="certificates">Certificates</TabsTrigger>
        </TabsList>
        <TabsContent value="education">
          <ResourceManager resource={education} />
        </TabsContent>
        <TabsContent value="awards">
          <ResourceManager resource={awards} />
        </TabsContent>
        <TabsContent value="certificates">
          <ResourceManager resource={certificates} />
        </TabsContent>
      </Tabs>
    </>
  );
}
