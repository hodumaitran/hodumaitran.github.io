import { useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

/** Server-side failure to map back onto the form. */
export interface SubmitFailure {
  /** field path -> message, e.g. { slug: "Slug already in use" } */
  fieldErrors?: Record<string, string>;
  /** message shown at the top of the form */
  formError?: string;
}

/** Throw from onSubmit to report server-side validation problems. */
export class FormSubmitError extends Error implements SubmitFailure {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
    public formError: string = message,
  ) {
    super(message);
    this.name = "FormSubmitError";
  }
}

/**
 * React Hook Form wired to a Zod schema. Values are typed from the schema,
 * validation runs on blur then on change (mode "onTouched").
 */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(schema: S, defaultValues: DefaultValues<z.infer<S>>) {
  return useForm<z.infer<S>>({
    resolver: zodResolver(schema) as unknown as Resolver<z.infer<S>>,
    defaultValues,
    mode: "onTouched",
  });
}
