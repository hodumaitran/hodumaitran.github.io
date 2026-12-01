import { Badge, type BadgeTone } from "../ui/Badge";

export type ContentStatus =
  | "draft"
  | "published"
  | "archived"
  | "visible"
  | "hidden"
  | "changes" // edited since the current published snapshot
  | "unpublished" // has content, never published
  | "empty"; // nothing to publish yet

const MAP: Record<ContentStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "ok" },
  archived: { label: "Archived", tone: "warn" },
  visible: { label: "Visible", tone: "ok" },
  hidden: { label: "Hidden", tone: "neutral" },
  changes: { label: "Unpublished changes", tone: "accent" },
  unpublished: { label: "Not published", tone: "warn" },
  empty: { label: "No content", tone: "neutral" },
};

/** Status is always conveyed by text, never by colour alone. */
export function StatusBadge({ status }: { status: ContentStatus }) {
  const { label, tone } = MAP[status];
  return <Badge tone={tone}>{label}</Badge>;
}
