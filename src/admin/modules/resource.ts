import type { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SelectOption } from "../ui/Select";
import type { Field, Row, Values } from "./schema";
import { check, db, loadMedia } from "../../cms/content/db";
import type { CmsClient } from "../../cms/lib/supabase";
import type { MediaAsset } from "../../cms/media/upload";

export type Visibility = { column: "visible" } | { column: "status"; publishedAt?: string };

export interface Resource {
  noun: string;
  plural: string;
  table: string;
  fields: Field[];
  defaults?: Values;
  /** form field -> media_id column, for image / file fields */
  mediaColumns?: Record<string, string>;
  /** PostgREST select string (use embeds for side tables). Default "*". */
  select?: string;
  order?: string;
  visibility?: Visibility;
  title: (row: Row) => string;
  subtitle?: (row: Row) => string | null | undefined;
  /** extra form values derived from an embedded row (tags) */
  fromRow?: (row: Row) => Values;
  /** extra columns computed at save time (slug, published_at…) */
  prepare?: (values: Values, existing: Row | null) => Row;
  /** write side tables after the main row is saved */
  saveExtra?: (client: CmsClient, id: string, values: Values) => Promise<void>;
  refine?: (v: Values, ctx: z.RefinementCtx) => void;
  /** dynamic select options per field name */
  useOptions?: () => Record<string, SelectOption[]>;
  emptyText?: string;
  formColumns?: 1 | 2;
}

export type DbRow = Row & { id: string; sort_order?: number };

export const keyOf = (r: Resource) => ["content", r.table];

/** A loosely typed table handle: the resource config decides the columns. */
export const table = (name: string) => db().from(name as "skills");

async function fetchRows(r: Resource): Promise<{ rows: DbRow[]; media: Map<string, MediaAsset> }> {
  const col = r.order ?? "sort_order";
  const data = check(await table(r.table).select(r.select ?? "*").order(col, { ascending: true }).order("created_at", { ascending: true })) as unknown as DbRow[];
  const cols = Object.values(r.mediaColumns ?? {});
  const media = await loadMedia(data.flatMap((row) => cols.map((c) => row[c] as string | null)));
  return { rows: data, media };
}

export function useResourceRows(r: Resource) {
  return useQuery({ queryKey: keyOf(r), queryFn: () => fetchRows(r) });
}

export function useInvalidate(r: Resource) {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: keyOf(r) }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);
}

