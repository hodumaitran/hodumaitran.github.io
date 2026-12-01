import { useState, type ReactNode } from "react";
import { Button } from "../ui/Button";
import { Dialog, DialogContent } from "../ui/Dialog";
import { useReturnFocus } from "../ui/useReturnFocus";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  /** May be async; the dialog stays open and shows progress until it settles. */
  onConfirm: () => void | Promise<void>;
  /** Extra content between description and buttons */
  children?: ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  children,
  onCloseAutoFocus,
}: ConfirmDialogProps) {
  const returnFocus = useReturnFocus(open);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (busy) return; // duplicate-click guard
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        setError(null);
        onOpenChange(o);
      }}
    >
      <DialogContent
        title={title}
        description={description}
        onCloseAutoFocus={onCloseAutoFocus ?? returnFocus}
        footer={
          <>
            <Button onClick={() => onOpenChange(false)} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button variant={tone === "danger" ? "danger" : "primary"} loading={busy} onClick={run}>
              {confirmLabel}
            </Button>
          </>
        }
      >
        {children}
        {error && (
          <p role="alert" className="mt-3 rounded-md border border-danger/30 bg-danger-soft px-2.5 py-1.5 text-xs text-danger">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DeleteConfirmDialog({
  itemLabel,
  open,
  onOpenChange,
  onConfirm,
  consequences,
}: {
  itemLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  /** e.g. "Its images and links will also be removed." */
  consequences?: ReactNode;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete “${itemLabel}”?`}
      description={
        <>
          This action cannot be undone.{consequences && <> {consequences}</>}
        </>
      }
      confirmLabel="Delete"
      tone="danger"
      onConfirm={onConfirm}
    />
  );
}
