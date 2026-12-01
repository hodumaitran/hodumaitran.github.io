import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { DropdownMenu as M } from "radix-ui";
import { cn } from "./cn";

export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;
export const DropdownMenuSeparator = () => <M.Separator className="my-1 h-px bg-zinc-200" />;

export function DropdownMenuContent({ className, align = "end", ...rest }: ComponentPropsWithoutRef<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        className={cn(
          "anim-pop z-50 min-w-48 overflow-hidden rounded-md border border-zinc-200 bg-white p-1 shadow-md",
          className,
        )}
        {...rest}
      />
    </M.Portal>
  );
}

const itemClass =
  "flex h-8 cursor-default select-none items-center gap-2 rounded-sm px-2 text-[13px] text-zinc-900 outline-none " +
  "data-[disabled]:opacity-50 data-[highlighted]:bg-zinc-100";

export function DropdownMenuItem({
  icon,
  danger,
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<typeof M.Item> & { icon?: ReactNode; danger?: boolean }) {
  return (
    <M.Item className={cn(itemClass, danger && "text-danger data-[highlighted]:bg-danger-soft", className)} {...rest}>
      {icon && <span aria-hidden className="flex h-4 w-4 items-center justify-center text-zinc-600">{icon}</span>}
      {children}
    </M.Item>
  );
}

export function DropdownMenuLabel({ children }: { children: ReactNode }) {
  return <M.Label className="px-2 py-1.5 text-xs text-zinc-600">{children}</M.Label>;
}
