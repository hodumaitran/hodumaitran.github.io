import { createContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Controller,
  FormProvider,
  useFormContext,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import { Button } from "../../ui/Button";
import { cn } from "../../ui/cn";
import { UnsavedChangesGuard } from "./UnsavedChangesGuard";
import type { SubmitFailure } from "./useZodForm";

const FormErrorContext = createContext<string | null>(null);

export interface FormProps<V extends FieldValues> {
  form: UseFormReturn<V>;
  /** Throw FormSubmitError (or resolve with a SubmitFailure) to surface server errors. */
  onSubmit: (values: V) => Promise<SubmitFailure | void> | SubmitFailure | void;
  children: ReactNode;
  className?: string;
  /** Warn before leaving with unsaved changes. Default true. */
  guardNavigation?: boolean;
}

/**
 * <form> + FormProvider with: duplicate-submit prevention, server error
 * mapping, dirty-state reset after a successful save, and the unsaved-changes
 * guard.
 */
export function Form<V extends FieldValues>({ form, onSubmit, children, className, guardNavigation = true }: FormProps<V>) {
  const [formError, setFormError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const { isDirty, isSubmitting, isSubmitSuccessful } = form.formState;

  // A clean form (after Reset or a successful save) carries no stale server error.
  useEffect(() => {
    if (!isDirty) setFormError(null);
  }, [isDirty]);

  const submit = form.handleSubmit(async (values) => {
    if (inFlight.current) return; // second click/Enter while saving: ignore
    inFlight.current = true;
    setFormError(null);
    try {
      const failure = await onSubmit(values);
      if (failure && (failure.fieldErrors || failure.formError)) throw Object.assign(new Error(failure.formError), failure);
      form.reset(values); // saved values become the new baseline => not dirty
    } catch (e) {
      const f = e as Partial<SubmitFailure> & Error;
      for (const [name, message] of Object.entries(f.fieldErrors ?? {})) {
        form.setError(name as Path<V>, { type: "server", message });
      }
      setFormError(f.formError ?? (f.fieldErrors ? "Please fix the highlighted fields." : f.message || "Saving failed."));
    } finally {
      inFlight.current = false;
    }
  });

  return (
    <FormProvider {...form}>
      <FormErrorContext.Provider value={formError}>
        <form onSubmit={submit} noValidate className={cn("min-w-0", className)} aria-busy={isSubmitting || undefined}>
          {formError && (
            <p role="alert" className="mb-4 rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-[13px] text-danger">
              {formError}
            </p>
          )}
          {children}
        </form>
        {guardNavigation && <UnsavedChangesGuard when={isDirty && !isSubmitting && !isSubmitSuccessful} />}
      </FormErrorContext.Provider>
    </FormProvider>
  );
}

export interface FieldRenderProps {
  id: string;
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  onChange: (...event: unknown[]) => void;
  onBlur: () => void;
  ref: (instance: unknown) => void;
  invalid: boolean;
  disabled: boolean;
  /** Spread onto native inputs: id, name, value, handlers, ARIA wiring. */
  inputProps: {
    id: string;
    name: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    value: any;
    onChange: (...event: unknown[]) => void;
    onBlur: () => void;
    ref: (instance: unknown) => void;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
    "aria-required": boolean | undefined;
    disabled: boolean;
  };
}

export interface FormFieldProps<V extends FieldValues> {
  name: Path<V>;
  label: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  children: (field: FieldRenderProps) => ReactNode;
}

/** Label + control + hint + inline error, wired with ids so screen readers announce all of it. */
export function FormField<V extends FieldValues>({ name, label, description, required, disabled, className, children }: FormFieldProps<V>) {
  const { control, formState } = useFormContext<V>();
  const uid = useId();
  const id = `${uid}-${name}`;
  const hintId = description ? `${id}-hint` : undefined;
  const errId = `${id}-error`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message;
        const invalid = Boolean(fieldState.error);
        const describedBy = [hintId, invalid ? errId : undefined].filter(Boolean).join(" ") || undefined;
        const isDisabled = Boolean(disabled) || formState.isSubmitting;
        const props = {
          id,
          name: field.name,
          value: field.value ?? "",
          onChange: field.onChange as (...e: unknown[]) => void,
          onBlur: field.onBlur,
          ref: field.ref as (i: unknown) => void,
          "aria-invalid": invalid || undefined,
          "aria-describedby": describedBy,
          "aria-required": required || undefined,
          disabled: isDisabled,
        };
        return (
          <div className={cn("space-y-1", className)}>
            <label htmlFor={id} className="block text-[13px] font-medium text-zinc-900">
              {label}
              {required && (
                <span aria-hidden className="ml-0.5 text-danger">
                  *
                </span>
              )}
              {required && <span className="sr-only"> (required)</span>}
            </label>
            {description && (
              <p id={hintId} className="text-xs text-zinc-600">
                {description}
              </p>
            )}
            {children({ ...props, invalid, inputProps: props })}
            {invalid && (
              <p id={errId} role="alert" className="text-xs text-danger">
                {message}
              </p>
            )}
          </div>
        );
      }}
    />
  );
}

export function FormSection({ title, description, children, columns = 1 }: { title: string; description?: string; children: ReactNode; columns?: 1 | 2 }) {
  return (
    <section className="grid gap-4 border-b border-zinc-200 py-5 first:pt-0 md:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
        {description && <p className="mt-1 text-xs text-zinc-600">{description}</p>}
      </div>
      <div className={cn("grid min-w-0 gap-4", columns === 2 && "sm:grid-cols-2")}>{children}</div>
    </section>
  );
}

/** Sticky save bar. Save is disabled until something changed; Reset restores the last saved values. */
export function FormActions({
  submitLabel = "Save changes",
  onCancel,
  children,
  sticky = true,
}: {
  submitLabel?: string;
  onCancel?: () => void;
  children?: ReactNode;
  /** Pin to the bottom of the viewport (default). Turn off when several forms share a page. */
  sticky?: boolean;
}) {
  const {
    reset,
    formState: { isDirty, isSubmitting },
  } = useFormContext();
  return (
    <div className={cn("flex flex-wrap items-center gap-2 border-t border-zinc-200 bg-white/95 py-3", sticky ? "sticky bottom-0 z-10 -mx-4 mt-6 px-4 sm:-mx-6 sm:px-6" : "mt-2")}>
      <Button type="submit" variant="primary" loading={isSubmitting} disabled={!isDirty}>
        {submitLabel}
      </Button>
      <Button disabled={!isDirty || isSubmitting} onClick={() => reset()}>
        Reset
      </Button>
      {onCancel && (
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
      )}
      {children}
      {isDirty && (
        <span role="status" className="ml-auto text-xs text-zinc-600">
          Unsaved changes
        </span>
      )}
    </div>
  );
}
