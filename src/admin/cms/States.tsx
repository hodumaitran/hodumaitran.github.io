import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Misc";
import { cn } from "../ui/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  headingLevel = 2,
}: {
  /** Use 3 when the state sits under an <h2> (e.g. inside a table section). */
  headingLevel?: 2 | 3;
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-4 py-10 text-center", className)}>
      <div aria-hidden className="mb-3 text-zinc-500">{icon ?? <Inbox className="h-6 w-6" />}</div>
      {headingLevel === 2 ? (
        <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      ) : (
        <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      )}
      {description && <p className="mt-1 max-w-sm text-[13px] text-zinc-600">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
  headingLevel = 2,
}: {
  headingLevel?: 2 | 3;
  title?: string;
  message?: ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center px-4 py-10 text-center", className)}>
      <AlertTriangle aria-hidden className="mb-3 h-6 w-6 text-danger" />
      {headingLevel === 2 ? (
        <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      ) : (
        <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      )}
      {message && <p className="mt-1 max-w-md break-words text-[13px] text-zinc-600">{message}</p>}
      {onRetry && (
        <Button className="mt-4" onClick={onRetry}>
          <RefreshCw aria-hidden className="h-3.5 w-3.5" /> Try again
        </Button>
      )}
    </div>
  );
}

/** Loading placeholder. Announces itself to assistive tech via role=status. */
export function LoadingSkeleton({
  variant = "lines",
  rows = 4,
  label = "Loading",
}: {
  variant?: "lines" | "form" | "stats";
  rows?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}…</span>
      {variant === "stats" && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: rows }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      )}
      {variant === "form" && (
        <div className="space-y-4">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      )}
      {variant === "lines" && (
        <div className="space-y-2">
          {Array.from({ length: rows }, (_, i) => (
            <Skeleton key={i} className="h-5" style={{ width: `${95 - (i % 3) * 15}%` }} />
          ))}
        </div>
      )}
    </div>
  );
}
