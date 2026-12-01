import { forwardRef } from "react";
import { Select as S } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "./cn";
import { fieldBase } from "./fieldStyles";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}

/** Radix Select: keyboard + screen-reader accessible. Option values must be non-empty. */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  { id, value, onValueChange, options, placeholder = "Select…", disabled, invalid, className, ...aria },
  ref,
) {
  return (
    // Always controlled ("" shows the placeholder) so it never flips controlled/uncontrolled.
    <S.Root value={value ?? ""} onValueChange={onValueChange} disabled={disabled}>
      <S.Trigger
        ref={ref}
        id={id}
        aria-invalid={invalid || undefined}
        className={cn(fieldBase, "flex h-8 items-center justify-between gap-2 text-left data-[placeholder]:text-zinc-500", className)}
        {...aria}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon>
          <ChevronDown aria-hidden className="h-3.5 w-3.5 text-zinc-500" />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={4}
          className="anim-pop z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-zinc-200 bg-white shadow-md"
        >
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className="relative flex h-7 cursor-default select-none items-center rounded-sm pl-7 pr-2 text-[13px] text-zinc-900 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent-soft"
              >
                <S.ItemIndicator className="absolute left-2">
                  <Check aria-hidden className="h-3.5 w-3.5 text-accent" />
                </S.ItemIndicator>
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
});
