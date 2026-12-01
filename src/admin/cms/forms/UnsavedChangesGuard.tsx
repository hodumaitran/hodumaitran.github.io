import { useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";
import { ConfirmDialog } from "../ConfirmDialog";

/**
 * Blocks in-app navigation (data-router `useBlocker`) and tab close/refresh
 * (`beforeunload`) while `when` is true. Needs a data router
 * (createHashRouter / createMemoryRouter).
 */
export function UnsavedChangesGuard({ when, message = "You have unsaved changes that will be lost if you leave this page." }: { when: boolean; message?: string }) {
  const lastFocus = useRef<HTMLElement | null>(null);
  const blocker = useBlocker(() => {
    if (when) lastFocus.current = document.activeElement as HTMLElement | null;
    return when;
  });

  useEffect(() => {
    if (!when) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [when]);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => {
        if (!open && blocker.state === "blocked") blocker.reset();
      }}
      title="Leave without saving?"
      description={message}
      confirmLabel="Leave page"
      cancelLabel="Stay"
      tone="danger"
      onCloseAutoFocus={(e) => {
        e.preventDefault();
        lastFocus.current?.focus();
      }}
      onConfirm={() => {
        if (blocker.state === "blocked") blocker.proceed();
      }}
    />
  );
}
