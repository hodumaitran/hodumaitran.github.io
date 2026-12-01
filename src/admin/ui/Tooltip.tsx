import type { ReactElement, ReactNode } from "react";
import { Tooltip as T } from "radix-ui";

export const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <T.Provider delayDuration={300} skipDelayDuration={200}>
    {children}
  </T.Provider>
);

/**
 * Tooltip on hover AND keyboard focus. Never put essential information only
 * in a tooltip; for disabled controls wrap them in a focusable element.
 */
export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactElement; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className="anim-fade z-[60] max-w-60 rounded-md bg-zinc-900 px-2 py-1 text-xs text-white shadow"
        >
          {content}
          <T.Arrow className="fill-zinc-900" />
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
