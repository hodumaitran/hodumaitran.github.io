import type { ReactNode } from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "./cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export interface DialogContentProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Where focus goes after closing when the dialog has no trigger element. */
  onCloseAutoFocus?: (event: Event) => void;
  footer?: ReactNode;
  className?: string;
  /** Hide the visible title (kept for screen readers). */
  hideTitle?: boolean;
}

/**
 * Modal dialog. Radix handles focus trapping, focus return, Escape and
 * aria-modal; every dialog must have a title (and ideally a description).
 */
export function DialogContent({ title, description, children, footer, className, hideTitle, onCloseAutoFocus }: DialogContentProps) {
  return (
    <D.Portal>
      <D.Overlay className="anim-fade fixed inset-0 z-40 bg-zinc-900/40" />
      <D.Content
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          "anim-pop fixed left-1/2 top-1/2 z-50 flex max-h-[min(90vh,48rem)] w-[calc(100vw-1rem)] max-w-md min-w-0 -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl sm:w-[calc(100vw-2rem)]",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-4 py-3">
          <div className="min-w-0">
            <D.Title className={cn("text-sm font-semibold text-zinc-900", hideTitle && "sr-only")}>{title}</D.Title>
            {description ? (
              <D.Description className="mt-0.5 text-[13px] text-zinc-700">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          <D.Close
            aria-label="Close dialog"
            className="-mr-1 rounded-md p-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X aria-hidden className="h-4 w-4" />
          </D.Close>
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-3 text-[13px] text-zinc-800 empty:hidden">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-4 py-2.5">{footer}</div>}
      </D.Content>
    </D.Portal>
  );
}
