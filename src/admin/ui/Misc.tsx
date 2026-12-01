import type { HTMLAttributes } from "react";
import { Separator as Sep } from "radix-ui";
import { Toaster as SonnerToaster } from "sonner";
import { cn } from "./cn";

export function Separator({ className, vertical }: { className?: string; vertical?: boolean }) {
  return (
    <Sep.Root
      decorative
      orientation={vertical ? "vertical" : "horizontal"}
      className={cn("shrink-0 bg-zinc-200", vertical ? "h-full w-px" : "h-px w-full", className)}
    />
  );
}

/** Placeholder block shown while content loads. aria-hidden: pair with a role=status label. */
export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-zinc-200", className)} {...rest} />;
}

/** Mount once. Use `toast` from "./toast" to show messages. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-md !border !border-zinc-200 !text-[13px] !shadow-md",
        },
      }}
    />
  );
}
