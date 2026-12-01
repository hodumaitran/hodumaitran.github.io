import type { CmsClient } from "../lib/supabase";
import type { Database } from "../database.types";
import { safeObjectName, sanitizeOriginalName, validateFile, type FileRule } from "./validate";

export type MediaAsset = Database["public"]["Tables"]["media_assets"]["Row"];

export class UploadError extends Error {
  constructor(
    public code: "validation" | "auth" | "network" | "storage" | "database" | "aborted",
    message: string,
  ) {
    super(message);
    this.name = "UploadError";
  }
}

export interface MediaContext {
  client: CmsClient;
  /** Supabase API URL (e.g. http://127.0.0.1:54321) */
  url: string;
  /** Public anon key (sent as the apikey header) */
  anonKey: string;
}

export interface UploadOptions extends FileRule {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  altText?: string;
}

/** POST the raw file to Storage. XHR (for progress events) in browsers, fetch elsewhere. */
function sendObject(
  ctx: MediaContext,
  path: string,
  file: File,
  token: string,
  opts: UploadOptions,
): Promise<void> {
  const endpoint = `${ctx.url}/storage/v1/object/media-private/${path}`;
  const fail = (status: number, body: string) =>
    new UploadError(status === 401 || status === 403 ? "auth" : "storage", parseStorageError(body, status));

  if (typeof XMLHttpRequest === "undefined") {
    return fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, apikey: ctx.anonKey, "Content-Type": file.type, "x-upsert": "false" },
      body: file,
      signal: opts.signal,
    }).then(async (res) => {
      if (!res.ok) throw fail(res.status, await res.text());
      opts.onProgress?.(1);
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", ctx.anonKey);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        opts.onProgress?.(1);
        resolve();
      } else reject(fail(xhr.status, xhr.responseText));
    };
    xhr.onerror = () => reject(new UploadError("network", "Network error while uploading."));
    xhr.onabort = () => reject(new UploadError("aborted", "Upload cancelled."));
    opts.signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

function parseStorageError(body: string, status: number): string {
  try {
    const j = JSON.parse(body) as { message?: string; error?: string };
    return j.message ?? j.error ?? `Upload failed (${status}).`;
  } catch {
    return `Upload failed (${status}).`;
  }
}

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return null;
  try {
    const bmp = await createImageBitmap(file);
    const size = { width: bmp.width, height: bmp.height };
    bmp.close?.();
    return size;
  } catch {
    return null;
  }
}

/**
 * Validate → upload to the PRIVATE bucket under a random name → register in
 * media_assets. If registration fails the object is removed again, so a
 * failed upload never leaves an orphan. Nothing here is public: publishing
 * (copy to media-public) is a separate, explicit step.
 */
export async function uploadMedia(ctx: MediaContext, file: File, opts: UploadOptions): Promise<MediaAsset> {
  const check = await validateFile(file, opts);
  if (!check.ok) throw new UploadError("validation", check.message);

  const { data: sessionData } = await ctx.client.auth.getSession();
  const session = sessionData.session;
  if (!session) throw new UploadError("auth", "Your session has expired. Please sign in again.");

  const path = safeObjectName(check.ext);
  await sendObject(ctx, path, file, session.access_token, opts);

  const dims = await imageSize(file);
  const { data, error } = await ctx.client
    .from("media_assets")
    .insert({
      storage_path: path,
      original_name: sanitizeOriginalName(file.name),
      mime_type: check.mime,
      size_bytes: file.size,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      alt_text: opts.altText ?? null,
      created_by: session.user.id,
    })
    .select()
    .single();

  if (error || !data) {
    await ctx.client.storage.from("media-private").remove([path]); // roll back the orphan
    throw new UploadError("database", error?.message ?? "Could not register the uploaded file.");
  }
  return data;
}

/**
 * Remove an uploaded file again. The database refuses (FK / published-snapshot
 * guard) when the media is still referenced, in which case nothing is deleted.
 */
export async function removeMedia(client: CmsClient, asset: Pick<MediaAsset, "id" | "storage_path" | "published_at">): Promise<void> {
  const { error } = await client.from("media_assets").delete().eq("id", asset.id);
  if (error) {
    throw new UploadError(
      "database",
      error.code === "23503" ? "This file is still in use and cannot be removed." : error.message,
    );
  }
  await client.storage.from("media-private").remove([asset.storage_path]);
  if (asset.published_at) await client.storage.from("media-public").remove([asset.storage_path]);
}

export interface MediaListParams {
  search?: string;
  kind?: "image" | "pdf" | "all";
  page: number; // 1-based
  pageSize: number;
}

export async function listMedia(client: CmsClient, p: MediaListParams): Promise<{ rows: MediaAsset[]; total: number }> {
  let q = client.from("media_assets").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (p.kind === "image") q = q.like("mime_type", "image/%");
  if (p.kind === "pdf") q = q.eq("mime_type", "application/pdf");
  const term = p.search?.trim().replace(/[%_,()]/g, " ");
  if (term) q = q.or(`original_name.ilike.%${term}%,alt_text.ilike.%${term}%`);
  const from = (p.page - 1) * p.pageSize;
  const { data, count, error } = await q.range(from, from + p.pageSize - 1);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0 };
}

/** Private objects are only viewable by admins through short-lived signed URLs. */
export async function signedUrl(client: CmsClient, path: string, seconds = 3600): Promise<string> {
  const { data, error } = await client.storage.from("media-private").createSignedUrl(path, seconds);
  if (error || !data) throw error ?? new Error("Could not create a preview URL.");
  return data.signedUrl;
}
