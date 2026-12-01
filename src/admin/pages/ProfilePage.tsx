import { PageHeader } from "../cms/PageHeader";
import { SingletonForm } from "../modules/SingletonForm";
import { ResourceManager } from "../modules/ResourceManager";
import type { Resource } from "../modules/resource";
import type { Field } from "../modules/schema";

const profileFields: Field[] = [
  { name: "full_name", label: "Name", kind: "text", required: true, max: 120 },
  { name: "headline", label: "Title", kind: "text", max: 150, help: "Shown under your name, e.g. “Software Developer”." },
  { name: "intro", label: "Introduction", kind: "textarea", max: 1500, rows: 5, help: "The short text in the top section of the website." },
  { name: "location", label: "Location", kind: "text", max: 120 },
  { name: "avatar", label: "Avatar", kind: "image", help: "Shown in the top section." },
];

const aboutFields: Field[] = [
  { name: "heading", label: "Heading", kind: "text", max: 150, help: "First part of the section title." },
  { name: "heading_highlight", label: "Highlighted heading words", kind: "text", max: 150 },
  {
    name: "biography",
    label: "Text",
    kind: "textarea",
    rows: 10,
    max: 10000,
    help: "Separate paragraphs with a blank line. Put **double asterisks** around words to highlight them.",
  },
  { name: "image", label: "Image", kind: "image" },
];

const statsResource: Resource = {
  noun: "highlight",
  plural: "highlights",
  table: "achievements",
  fields: [
    { name: "value", label: "Value", kind: "text", required: true, max: 30, placeholder: "e.g. 15+" },
    { name: "label", label: "Label", kind: "text", required: true, max: 100, placeholder: "e.g. Projects completed" },
  ],
  visibility: { column: "visible" },
  title: (r) => `${r.value} — ${r.label}`,
  emptyText: "Small figures shown next to your About image.",
};

export function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile & About" description="Your name, title, introduction and About section. Remember to publish after saving." />
      <SingletonForm table="profiles" title="Profile" description="Top section of the website." fields={profileFields} mediaColumns={{ avatar: "avatar_media_id" }} />
      <SingletonForm table="about_sections" title="About" description="“About me” section." fields={aboutFields} mediaColumns={{ image: "image_media_id" }} />
      <ResourceManager resource={statsResource} heading="About highlights" />
    </>
  );
}
