import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import { Checkbox as C, Switch as S } from "radix-ui";
import { Check, Minus } from "lucide-react";
import { cn } from "./cn";

export const Checkbox = forwardRef<ElementRef<typeof C.Root>, ComponentPropsWithoutRef<typeof C.Root>>(function Checkbox(
  { className, checked, ...rest },
  ref,
) {
  return (
    <C.Root
      ref={ref}
      checked={checked}
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-zinc-400 bg-white transition-colors",
        "data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <C.Indicator className="text-white">
        {checked === "indeterminate" ? <Minus aria-hidden className="h-3 w-3" /> : <Check aria-hidden className="h-3 w-3" />}
      </C.Indicator>
    </C.Root>
  );
});

export const Switch = forwardRef<ElementRef<typeof S.Root>, ComponentPropsWithoutRef<typeof S.Root>>(function Switch(
  { className, ...rest },
  ref,
) {
  return (
    <S.Root
      ref={ref}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent bg-zinc-400 transition-colors",
        "data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <S.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" />
    </S.Root>
  );
});
