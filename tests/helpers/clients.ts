import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";
import { randomUUID } from "node:crypto";
import type { Database } from "../../src/cms/database.types";
import { localEnv } from "./env";

export type Client = SupabaseClient<Database>;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

/** Browser-equivalent anonymous client. */
export function anonClient(): Client {
  const e = localEnv();
  return createClient<Database>(e.url, e.anonKey, opts);
}

/** service_role client: test setup/teardown ONLY (bypasses RLS). */
export function serviceClient(): Client {
  const e = localEnv();
  return createClient<Database>(e.url, e.serviceRoleKey, opts);
}

/** Direct superuser SQL connection, for catalog inspection. */
export async function withPg<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: localEnv().dbUrl });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

export const TEST_PASSWORD = "correct-horse-battery-1";

export interface TestUser {
  id: string;
  email: string;
  password: string;
  client: Client;
}

/**
 * Creates a confirmed user through the Auth admin API, optionally registers
 * them as an administrator (service_role only), and returns a signed-in client.
 */
export async function createUser(kind: "admin" | "member"): Promise<TestUser> {
  const svc = serviceClient();
  const email = `${kind}-${randomUUID().slice(0, 8)}@test.local`;
  const { data, error } = await svc.auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  if (kind === "admin") {
    const r = await svc.from("admin_users").insert({ user_id: data.user.id });
    if (r.error) throw r.error;
  }
  const client = anonClient();
  const s = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (s.error) throw s.error;
  return { id: data.user.id, email, password: TEST_PASSWORD, client };
}

export async function deleteUser(id: string): Promise<void> {
  await serviceClient().auth.admin.deleteUser(id);
}

/** Tables the public API exposes, from the catalog (so new tables are covered automatically). */
export async function publicTables(): Promise<string[]> {
  return withPg(async (c) => {
    const r = await c.query<{ tablename: string }>(
      "select tablename from pg_tables where schemaname = 'public' order by 1",
    );
    return r.rows.map((x) => x.tablename);
  });
}

/** Wipes content written by tests. service_role only; local stack only. */
export async function resetContent(): Promise<void> {
  await withPg(async (c) => {
    // Snapshots first: the media delete guard inspects them.
    await c.query(`
      truncate public.content_snapshots;
      update public.profiles set full_name = null, display_name = null, headline = null, intro = null,
             location = null, contact_email = null, resume_id = null,
             avatar_media_id = null, cover_media_id = null;
      update public.site_settings set logo_media_id = null;
      update public.seo_settings set og_image_media_id = null, favicon_media_id = null;
      update public.about_sections set image_media_id = null, heading = null, heading_highlight = null, biography = null;
      update public.site_sections set visible = (key <> 'ai_automation'),
             sort_order = case key when 'hero' then 0 when 'about' then 10 when 'skills' then 20
               when 'projects' then 30 when 'ai_automation' then 40 when 'timeline' then 50 else 60 end;
      update public.resumes set is_active = false;
      delete from public.ai_capabilities;
      delete from public.projects;
      delete from public.experiences;
      delete from public.technologies;
      delete from public.skills;
      delete from public.skill_categories;
      delete from public.project_categories;
      delete from public.education;
      delete from public.awards;
      delete from public.certificates;
      delete from public.resumes;
      delete from public.achievements;
      delete from public.social_links;
      delete from public.profile_titles;
      delete from public.seo_pages;
      delete from public.media_assets;
      truncate public.content_revisions, public.audit_logs;
    `);
  });
}

/** Small valid media_assets row (no storage object needed for DB-level tests). */
export async function insertMedia(
  svc: Client,
  over: Partial<Database["public"]["Tables"]["media_assets"]["Insert"]> = {},
) {
  const id = randomUUID();
  const mime = over.mime_type ?? "image/png";
  const ext = mime === "application/pdf" ? "pdf" : mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
  const { data, error } = await svc
    .from("media_assets")
    .insert({ storage_path: `${id}.${ext}`, mime_type: mime, size_bytes: 1234, ...over })
    .select()
    .single();
  if (error) throw error;
  return data;
}
