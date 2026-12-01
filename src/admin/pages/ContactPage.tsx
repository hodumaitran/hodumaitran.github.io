import { PageHeader } from "../cms/PageHeader";
import { SingletonForm } from "../modules/SingletonForm";
import { ResourceManager } from "../modules/ResourceManager";
import type { Resource } from "../modules/resource";
import type { Field } from "../modules/schema";
import { SOCIAL_ICON_KEYS } from "../../cms/public/icons";

const contactFields: Field[] = [
  { name: "contact_email", label: "Contact email", kind: "text", max: 200, placeholder: "you@example.com", help: "Shown on the website; messages from the contact form are sent here." },
];

const social: Resource = {
  noun: "link",
  plural: "social links",
  table: "social_links",
  fields: [
    { name: "platform", label: "Name", kind: "text", required: true, max: 50, placeholder: "GitHub" },
    { name: "icon", label: "Icon", kind: "select", options: SOCIAL_ICON_KEYS.map((k) => ({ value: k, label: k })) },
    { name: "url", label: "Link", kind: "url", required: true, wide: true },
    { name: "show_in_hero", label: "Show in top section", kind: "switch" },
    { name: "show_in_contact", label: "Show in contact section", kind: "switch" },
    { name: "show_in_footer", label: "Show in footer", kind: "switch" },
  ],
  defaults: { show_in_hero: true, show_in_contact: true, show_in_footer: true, icon: "link" },
  visibility: { column: "visible" },
  title: (r) => String(r.platform),
  subtitle: (r) => String(r.url),
};

export function ContactPage() {
  return (
    <>
      <PageHeader title="Contact & Social Links" description="Where visitors can reach you." />
      <SingletonForm table="profiles" title="Contact" fields={contactFields} />
      <ResourceManager resource={social} heading="Social links" />
    </>
  );
}
