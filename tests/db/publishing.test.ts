import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anonClient,
  createUser,
  deleteUser,
  insertMedia,
  resetContent,
  serviceClient,
  type TestUser,
} from "../helpers/clients";

// End-to-end publishing: working tables -> snapshot -> what anonymous sees.
const svc = serviceClient();
let admin: TestUser;
let member: TestUser;

type Site = { projects?: { projects: Array<Record<string, unknown>> }; _published_at?: string } & Record<string, unknown>;
const publicSite = async (): Promise<Site> => {
  const { data, error } = await anonClient().rpc("get_published_site");
  expect(error).toBeNull();
  return data as unknown as Site;
};
const titles = (s: Site) => (s.projects?.projects ?? []).map((p) => p.title);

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

describe("draft vs published", () => {
  it("nothing is public before the first publish", async () => {
    expect(await publicSite()).toEqual({ _published_at: null });
  });

  it("publishing exposes only published projects", async () => {
    const a = admin.client;
    expect((await a.from("projects").insert({ slug: "pub-one", title: "Published One", status: "published", short_description: "visible", live_url: "https://example.com", repo_url: "https://github.com/x/y", hide_repo_link: true })).error).toBeNull();
    expect((await a.from("projects").insert({ slug: "draft-one", title: "Draft One", status: "draft" })).error).toBeNull();
    expect((await a.from("projects").insert({ slug: "arch-one", title: "Archived One", status: "archived" })).error).toBeNull();

    const pub = await a.rpc("publish_content", { p_modules: ["projects"] });
    expect(pub.error).toBeNull();
    expect(pub.data).toEqual({ projects: 1 });

    const site = await publicSite();
    expect(titles(site)).toEqual(["Published One"]);
    const raw = JSON.stringify(site);
    expect(raw).not.toContain("Draft One");
    expect(raw).not.toContain("Archived One");
  });

  it("honours hide_repo_link (private repository URL never reaches the public payload)", async () => {
    const p = (await publicSite()).projects!.projects[0];
    expect(p.repo_url).toBeNull();
    expect(p.live_url).toBe("https://example.com");
  });

  it("editing a published record does NOT change the public site until re-publish", async () => {
    await admin.client.from("projects").update({ title: "Edited Title" }).eq("slug", "pub-one");
    expect(titles(await publicSite())).toEqual(["Published One"]);
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    expect(titles(await publicSite())).toEqual(["Edited Title"]);
  });

  it("publishing a draft makes it public; unpublishing + republish hides it", async () => {
    await admin.client.from("projects").update({ status: "published" }).eq("slug", "draft-one");
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    expect(titles(await publicSite()).sort()).toEqual(["Draft One", "Edited Title"]);
    await admin.client.from("projects").update({ status: "draft" }).eq("slug", "draft-one");
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    expect(titles(await publicSite())).toEqual(["Edited Title"]);
  });

  it("restoring an earlier revision creates a NEW current version and keeps history", async () => {
    const before = await svc.from("content_snapshots").select("version").eq("module", "projects").order("version");
    expect(before.data!.length).toBe(4);
    const r = await admin.client.rpc("restore_snapshot", { p_module: "projects", p_version: 1 });
    expect(r.error).toBeNull();
    expect(r.data).toBe(5);
    expect(titles(await publicSite())).toEqual(["Published One"]); // original title from v1
    const current = await svc.from("content_snapshots").select("version").eq("module", "projects").eq("is_current", true);
    expect(current.data).toEqual([{ version: 5 }]);
    const all = await svc.from("content_snapshots").select("version").eq("module", "projects");
    expect(all.data).toHaveLength(5); // history preserved
  });

  it("anonymous can read only current snapshots directly, never history", async () => {
    const { data, error } = await anonClient().from("content_snapshots").select("module, version, is_current");
    expect(error).toBeNull();
    expect(data!.every((r) => r.is_current)).toBe(true);
    expect(data!.filter((r) => r.module === "projects")).toHaveLength(1);
  });

  it("is atomic: a failing module aborts the whole publish", async () => {
    const before = await svc.from("content_snapshots").select("id", { count: "exact", head: true });
    const r = await admin.client.rpc("publish_content", { p_modules: ["profile", "no_such_module"] });
    expect(r.error?.message).toMatch(/Unknown module/);
    const after = await svc.from("content_snapshots").select("id", { count: "exact", head: true });
    expect(after.count).toBe(before.count);
  });
});

describe("publishing authorization", () => {
  it("anonymous cannot publish or restore", async () => {
    const a = anonClient();
    expect((await a.rpc("publish_content", { p_modules: ["profile"] })).error?.code).toBe("42501");
    expect((await a.rpc("restore_snapshot", { p_module: "projects", p_version: 1 })).error?.code).toBe("42501");
  });
  it("a non-admin cannot publish", async () => {
    expect((await member.client.rpc("publish_content", { p_modules: ["profile"] })).error?.message).toMatch(/Administrator/);
  });
  it("nobody can write snapshots through the table API", async () => {
    const row = { module: "profile", version: 77, payload: { evil: true } };
    expect((await anonClient().from("content_snapshots").insert(row)).error?.code).toBe("42501");
    expect((await member.client.from("content_snapshots").insert(row)).error?.code).toBe("42501");
    expect((await admin.client.from("content_snapshots").insert(row)).error?.code).toBe("42501");
    expect((await admin.client.from("content_snapshots").update({ is_current: false }).eq("module", "projects")).error?.code).toBe("42501");
    expect((await admin.client.from("content_snapshots").delete().eq("module", "projects")).error?.code).toBe("42501");
  });
  it("internal payload builder is not callable by clients", async () => {
    const r = await admin.client.rpc("build_module_payload" as never, { p_module: "profile" } as never);
    expect(r.error).not.toBeNull();
  });
});

describe("media in snapshots", () => {
  it("unpublished (private) media never appears in the public payload", async () => {
    const m = await insertMedia(svc); // published_at is null: still only in media-private
    await admin.client.from("projects").update({ thumbnail_media_id: m.id }).eq("slug", "pub-one");
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    const p = (await publicSite()).projects!.projects[0];
    expect(p.thumbnail).toBeNull();
    expect(JSON.stringify(await publicSite())).not.toContain(m.storage_path);

    await svc.from("media_assets").update({ published_at: new Date().toISOString(), alt_text: "Thumb" }).eq("id", m.id);
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    const after = (await publicSite()).projects!.projects[0];
    expect(after.thumbnail).toMatchObject({ path: m.storage_path, alt: "Thumb" });
  });
});

describe("other modules publish correctly", () => {
  it("hidden items stay out; ordering is respected", async () => {
    await admin.client.from("skill_categories").insert({ name: "Frontend", slug: "frontend", sort_order: 2 });
    const hiddenCat = await admin.client.from("skill_categories").insert({ name: "Secret", slug: "secret", visible: false }).select().single();
    const cat = await svc.from("skill_categories").select("id").eq("slug", "frontend").single();
    const ins = await admin.client.from("skills").insert([
      { category_id: cat.data!.id, name: "B", slug: "b", sort_order: 2 },
      { category_id: cat.data!.id, name: "A", slug: "a", sort_order: 1 },
      { category_id: cat.data!.id, name: "Hidden", slug: "hidden", sort_order: 3, visible: false },
      { category_id: hiddenCat.data!.id, name: "InHiddenCategory", slug: "in-hidden" },
    ], { defaultToNull: false });
    expect(ins.error).toBeNull();
    const pub = await admin.client.rpc("publish_content", { p_modules: ["skills"] });
    expect(pub.error).toBeNull();
    const site = (await publicSite()) as unknown as { skills: { categories: Array<{ slug: string; skills: Array<{ name: string }> }> } };
    expect(site.skills.categories.map((c) => c.slug)).toEqual(["frontend"]);
    expect(site.skills.categories[0].skills.map((s) => s.name)).toEqual(["A", "B"]);
    expect(JSON.stringify(site)).not.toContain("InHiddenCategory");
  });

  it("hidden sections are excluded from the settings snapshot; AI section starts hidden", async () => {
    await admin.client.rpc("publish_content", { p_modules: ["settings"] });
    const site = (await publicSite()) as unknown as { settings: { sections: Array<{ key: string }> } };
    const keys = site.settings.sections.map((s) => s.key);
    expect(keys).not.toContain("ai_automation");
    expect(keys).toEqual(["hero", "about", "skills", "projects", "timeline", "contact"]);
    await admin.client.from("site_sections").update({ sort_order: 5 }).eq("key", "contact");
    await admin.client.from("site_sections").update({ visible: false }).eq("key", "about");
    await admin.client.rpc("publish_content", { p_modules: ["settings"] });
    const s2 = (await publicSite()) as unknown as { settings: { sections: Array<{ key: string }> } };
    expect(s2.settings.sections.map((s) => s.key)).toEqual(["hero", "contact", "skills", "projects", "timeline"]);
  });

  it("publishing every module at once succeeds and is a single transaction", async () => {
    const r = await admin.client.rpc("publish_content");
    expect(r.error).toBeNull();
    expect(Object.keys(r.data as object).sort()).toEqual(
      ["about","awards","certificates","contact","education","experience","ai_automation","profile","projects","resume","seo","settings","skills"].sort(),
    );
  });
});
