import type { ComponentPropsWithoutRef } from "react";
import { Tabs as T } from "radix-ui";
import { cn } from "./cn";

export const Tabs = T.Root;

export function TabsList({ className, ...rest }: ComponentPropsWithoutRef<typeof T.List>) {
  return <T.List className={cn("flex gap-1 border-b border-zinc-200", className)} {...rest} />;
}

export function TabsTrigger({ className, ...rest }: ComponentPropsWithoutRef<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "-mb-px h-8 border-b-2 border-transparent px-3 text-[13px] font-medium text-zinc-600 hover:text-zinc-900",
        "data-[state=active]:border-accent data-[state=active]:text-zinc-900",
        className,
      )}
      {...rest}
    />
  );
}

export function TabsContent({ className, ...rest }: ComponentPropsWithoutRef<typeof T.Content>) {
  return <T.Content className={cn("pt-4", className)} {...rest} />;
}
