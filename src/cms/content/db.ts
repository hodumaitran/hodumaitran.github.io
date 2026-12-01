import { supabase, type CmsClient } from "../lib/supabase";
import type { MediaAsset } from "../media/upload";

/** The signed-in browser client. Pages only render behind RequireAdmin, so this is set. */
export function db(): CmsClient {
  if (!supabase) throw new Error("The CMS backend is not configured.");
  return supabase;
}

/** Throws a readable error for a failed PostgREST call. */
export function check<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(friendly(res.error));
  return res.data as NonNullable<T>;
}

function friendly(e: { message: string; code?: string }): string {
  if (e.code === "23505") return "That value is already used by another item.";
  if (e.code === "23503") return "This item is still used by other content.";
  if (e.code === "23514") return "One of the values is not allowed (for example a link that is not http/https, or an end date before the start date).";
  if (e.code === "42501") return "You are not allowed to do this.";
  return e.message;
}

export const slugify = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item";

/** Loads media rows for a set of ids (for previews of already-saved images). */
export async function loadMedia(ids: Array<string | null | undefined>): Promise<Map<string, MediaAsset>> {
  const unique = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  const map = new Map<string, MediaAsset>();
  if (!unique.length) return map;
  const rows = check(await db().from("media_assets").select("*").in("id", unique));
  for (const r of rows) map.set(r.id, r);
  return map;
}

/** Find-or-create technologies by name (case-insensitive) and return their ids in order. */
export async function technologyIds(names: string[]): Promise<string[]> {
  const clean = [...new Map(names.map((n) => n.trim()).filter(Boolean).map((n) => [n.toLowerCase(), n])).values()];
  if (!clean.length) return [];
  const client = db();
  const existing = check(await client.from("technologies").select("id,name"));
  const byName = new Map(existing.map((t) => [t.name.toLowerCase(), t.id]));
  const slugs = new Set<string>(check(await client.from("technologies").select("slug")).map((t) => t.slug));
  for (const name of clean) {
    if (byName.has(name.toLowerCase())) continue;
    let slug = slugify(name);
    for (let i = 2; slugs.has(slug); i++) slug = `${slugify(name)}-${i}`;
    slugs.add(slug);
    const row = check(await client.from("technologies").insert({ name, slug }).select("id").single());
    byName.set(name.toLowerCase(), row.id);
  }
  return clean.map((n) => byName.get(n.toLowerCase())!);
}
