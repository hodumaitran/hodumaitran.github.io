import { z } from "zod";
import type { SelectOption } from "../ui/Select";
import type { MediaAsset } from "../../cms/media/upload";

export type FieldKind = "text" | "textarea" | "date" | "url" | "select" | "switch" | "image" | "file" | "tags";

export interface Field {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  max?: number;
  help?: string;
  rows?: number;
  placeholder?: string;
  /** static options for kind "select" (dynamic ones are passed to <FieldControl options>) */
  options?: SelectOption[];
  /** render across both columns */
  wide?: boolean;
  /** kind "text": the value is a short code, not free text */
  inputMode?: "text" | "numeric";
}

export type Values = Record<string, unknown>;
export type Row = Record<string, unknown> & { id?: string };

const URL_RE = /^https?:\/\/[^\s<>"']+$/i;

export function buildSchema(fields: Field[], refine?: (v: Values, ctx: z.RefinementCtx) => void) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) {
    switch (f.kind) {
      case "switch":
        shape[f.name] = z.boolean();
        break;
      case "image":
      case "file":
        shape[f.name] = z.custom<MediaAsset | null>().nullable();
        break;
      case "tags":
        shape[f.name] = z.array(z.string().trim().min(1).max(80)).max(30, "At most 30 items");
        break;
      default: {
        let s = z.string().trim();
        if (f.max) s = s.max(f.max, `${f.label} must be at most ${f.max} characters`);
        if (f.required) s = s.min(1, `${f.label} is required`);
        if (f.kind === "url") s = s.refine((v) => !v || URL_RE.test(v), "Enter a full link starting with http:// or https://");
        if (f.kind === "date") s = s.refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date");
        shape[f.name] = s;
      }
    }
  }
  const base = z.object(shape);
  return refine ? base.superRefine((v, ctx) => refine(v as Values, ctx)) : base;
}

/** DB row -> form values */
export function toFormValues(fields: Field[], row: Row | null, media: Map<string, MediaAsset>, mediaColumns: Record<string, string>, defaults: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    const fallback = defaults[f.name] ?? (f.kind === "switch" ? false : f.kind === "tags" ? [] : f.kind === "image" || f.kind === "file" ? null : "");
    if (!row) {
      out[f.name] = fallback;
      continue;
    }
    if (f.kind === "image" || f.kind === "file") {
      const id = row[mediaColumns[f.name]] as string | null | undefined;
      out[f.name] = (id && media.get(id)) || null;
    } else if (f.kind === "switch") out[f.name] = Boolean(row[f.name]);
    else if (f.kind === "tags") out[f.name] = (row[f.name] as string[] | undefined) ?? [];
    else out[f.name] = row[f.name] == null ? "" : String(row[f.name]);
  }
  return out;
}

/** form values -> DB columns (empty text becomes NULL, media becomes its id). */
export function toDbRow(fields: Field[], values: Values, mediaColumns: Record<string, string>): Row {
  const row: Row = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.kind === "tags") continue; // stored in side tables by the module
    if (f.kind === "image" || f.kind === "file") row[mediaColumns[f.name]] = (v as MediaAsset | null)?.id ?? null;
    else if (f.kind === "switch") row[f.name] = Boolean(v);
    else row[f.name] = typeof v === "string" && v.trim() === "" ? null : typeof v === "string" ? v.trim() : v;
  }
  return row;
}

