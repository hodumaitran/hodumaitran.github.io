import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "icon";

const base =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border text-[13px] font-medium " +
  "whitespace-nowrap select-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "border-accent bg-accent text-white hover:bg-accent-hover hover:border-accent-hover",
  secondary: "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100",
  ghost: "border-transparent bg-transparent text-zinc-700 hover:bg-zinc-100",
  danger: "border-danger bg-danger text-white hover:bg-danger-hover hover:border-danger-hover",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5",
  md: "h-8 px-3",
  icon: "h-8 w-8 p-0",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra?: string): string {
  return cn(base, variants[variant], sizes[size], extra);
}
