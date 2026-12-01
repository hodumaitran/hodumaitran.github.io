import { useState } from "react";
import { Archive, Eye, EyeOff, RotateCcw } from "lucide-react";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "./ConfirmDialog";
import { StatusBadge } from "./StatusBadge";

export interface PublishControlsProps {
  status: "draft" | "published" | "archived";
  /** Published record edited after publishing */
  hasUnpublishedChanges?: boolean;
  /** Each handler may be async; the matching button shows progress. Omit to hide an action. */
  onPublish?: () => void | Promise<void>;
  onUnpublish?: () => void | Promise<void>;
  onArchive?: () => void | Promise<void>;
  onRestore?: () => void | Promise<void>;
  /** Disable all actions, e.g. while the form has unsaved edits */
  disabled?: boolean;
}

/**
 * Draft → Published → Archived controls for one record. Presentational: the
 * module supplies the handlers (typically a status update followed by
 * `publish_content`). Destructive transitions ask for confirmation.
 */
export function PublishControls({ status, hasUnpublishedChanges, onPublish, onUnpublish, onArchive, onRestore, disabled }: PublishControlsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"unpublish" | "archive" | null>(null);

  const run = async (key: string, fn?: () => void | Promise<void>) => {
    if (!fn || busy) return;
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge status={status} />
      {status === "published" && hasUnpublishedChanges && <StatusBadge status="changes" />}

      {(status === "draft" || (status === "published" && hasUnpublishedChanges)) && onPublish && (
        <Button variant="primary" size="sm" disabled={disabled} loading={busy === "publish"} onClick={() => run("publish", onPublish)}>
          <Eye aria-hidden className="h-3.5 w-3.5" />
          {status === "draft" ? "Publish" : "Publish changes"}
        </Button>
      )}
      {status === "published" && onUnpublish && (
        <Button size="sm" disabled={disabled || busy !== null} onClick={() => setConfirm("unpublish")}>
          <EyeOff aria-hidden className="h-3.5 w-3.5" /> Unpublish
        </Button>
      )}
      {status !== "archived" && onArchive && (
        <Button size="sm" variant="ghost" disabled={disabled || busy !== null} onClick={() => setConfirm("archive")}>
          <Archive aria-hidden className="h-3.5 w-3.5" /> Archive
        </Button>
      )}
      {status === "archived" && onRestore && (
        <Button size="sm" disabled={disabled} loading={busy === "restore"} onClick={() => run("restore", onRestore)}>
          <RotateCcw aria-hidden className="h-3.5 w-3.5" /> Restore as draft
        </Button>
      )}

      <ConfirmDialog
        open={confirm === "unpublish"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Unpublish this item?"
        description="It will disappear from the public portfolio the next time content is published. You can publish it again at any time."
        confirmLabel="Unpublish"
        onConfirm={() => onUnpublish?.()}
      />
      <ConfirmDialog
        open={confirm === "archive"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Archive this item?"
        description="Archived items are hidden from the portfolio and from default lists. You can restore them later."
        confirmLabel="Archive"
        onConfirm={() => onArchive?.()}
      />
    </div>
  );
}
