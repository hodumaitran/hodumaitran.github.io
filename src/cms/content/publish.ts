import { check, db } from "./db";

/** The sections the public site reads. SEO / settings / AI modules are intentionally not part of this CMS. */
export const PUBLISH_MODULES = ["profile", "about", "skills", "projects", "experience", "education", "awards", "certificates", "resume", "contact"];

/**
 * Publish = (1) copy the images/PDFs that content actually uses from the
 * private bucket to the public one, (2) freeze a new snapshot of every module.
 * The public site reads the snapshot, so a change is visible on the next page load.
 */
export async function publishAll(): Promise<{ versions: Record<string, number>; mediaCopied: number }> {
  const client = db();
  const pending = check(await client.rpc("media_pending_publish"));
  for (const m of pending) {
    const { error } = await client.storage.from("media-private").copy(m.storage_path, m.storage_path, { destinationBucket: "media-public" });
    // "already exists" means an earlier attempt copied it: fine, just record it as published
    if (error && !/exists|duplicate/i.test(error.message)) throw new Error(`Could not publish file ${m.storage_path}: ${error.message}`);
  }
  if (pending.length) {
    check(
      await client
        .from("media_assets")
        .update({ published_at: new Date().toISOString() })
        .in(
          "id",
          pending.map((m) => m.id),
        ),
    );
  }
  const versions = check(await client.rpc("publish_content", { p_modules: PUBLISH_MODULES, p_note: "Published from the admin" }));
  return { versions: versions as Record<string, number>, mediaCopied: pending.length };
}
