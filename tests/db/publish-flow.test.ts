import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, createUser, deleteUser, resetContent, serviceClient, type TestUser } from "../helpers/clients";
import { PUBLISH_MODULES } from "../../src/cms/content/publish";

// The CMS publish contract against the real database: only media that content
// actually uses is queued for the public bucket, and a publish makes it visible to anon.
const svc = serviceClient();
let admin: TestUser;
let member: TestUser;

beforeAll(async () => {
  await resetContent();
  admin = await createUser("admin");
  member = await createUser("member");
});
afterAll(async () => {
  await deleteUser(admin.id);
  await deleteUser(member.id);
  await resetContent();
});

async function media() {
  const { data, error } = await svc
    .from("media_assets")
    .insert({ storage_path: `${randomUUID()}.png`, mime_type: "image/png", size_bytes: 100 })
    .select("id,storage_path")
    .single();
  if (error) throw error;
  return data;
}

describe("media_pending_publish", () => {
  it("is refused to anonymous visitors and non-admins", async () => {
    expect((await anonClient().rpc("media_pending_publish")).error?.code).toBe("42501");
    expect((await member.client.rpc("media_pending_publish")).error?.code).toBe("42501");
  });

  it("lists only unpublished media that content references", async () => {
    const used = await media();
    const unused = await media();
    const { error } = await svc.from("projects").insert({
      slug: "flow-test",
      title: "Flow test",
      status: "published",
      published_at: new Date().toISOString(),
      thumbnail_media_id: used.id,
    });
    expect(error).toBeNull();

    const { data, error: e2 } = await admin.client.rpc("media_pending_publish");
    expect(e2).toBeNull();
    const ids = (data ?? []).map((m) => m.id);
    expect(ids).toContain(used.id);
    expect(ids).not.toContain(unused.id);
  });

  it("stops listing a file once it is marked published, and publish exposes it to anon", async () => {
    const { data: pending } = await admin.client.rpc("media_pending_publish");
    for (const m of pending ?? []) {
      const r = await admin.client.from("media_assets").update({ published_at: new Date().toISOString() }).eq("id", m.id);
      expect(r.error).toBeNull();
    }
    expect((await admin.client.rpc("media_pending_publish")).data).toEqual([]);

    const pub = await admin.client.rpc("publish_content", { p_modules: PUBLISH_MODULES, p_note: "test" });
    expect(pub.error).toBeNull();

    const site = (await anonClient().rpc("get_published_site")).data as { projects?: { projects: Array<{ title: string; thumbnail: { path: string } | null }> } };
    const project = site.projects?.projects.find((p) => p.title === "Flow test");
    expect(project?.thumbnail?.path).toMatch(/\.png$/);
  });

  it("a draft project and its unpublished image never reach the public snapshot", async () => {
    const m = await media();
    await svc.from("projects").insert({ slug: "draft-flow", title: "Draft flow", status: "draft", thumbnail_media_id: m.id });
    await admin.client.rpc("publish_content", { p_modules: ["projects"], p_note: "test" });
    const site = (await anonClient().rpc("get_published_site")).data as { projects?: { projects: Array<{ title: string }> } };
    expect(site.projects?.projects.map((p) => p.title)).not.toContain("Draft flow");
  });
});
