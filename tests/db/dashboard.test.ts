import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, createUser, deleteUser, resetContent, serviceClient, type TestUser } from "../helpers/clients";
import { fetchDashboard, MODULE_KEYS } from "../../src/cms/dashboard/dashboard";

// admin_dashboard(): one round trip, admin-only, real data. Real local Postgres.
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

describe("authorization", () => {
  it("anonymous cannot call it", async () => {
    const { error } = await anonClient().rpc("admin_dashboard");
    expect(error?.code).toBe("42501");
  });
  it("a signed-in non-admin is refused", async () => {
    const { error } = await member.client.rpc("admin_dashboard");
    expect(error?.code).toBe("42501");
    expect(error?.message).toMatch(/Administrator/);
  });
});

describe("empty database", () => {
  it("returns zeros, 'empty' module statuses and no activity (nothing fabricated)", async () => {
    const d = await fetchDashboard(admin.client); // also validates the response shape with zod
    expect(d.counts).toEqual({
      projects: { total: 0, published: 0, draft: 0, archived: 0 },
      skills: 0,
      experiences: 0,
      education: 0,
      certificates: 0,
      awards: 0,
    });
    for (const k of MODULE_KEYS) {
      expect(d.modules[k]).toMatchObject({ status: "empty", published_version: null, published_at: null });
    }
    expect(d.activity).toEqual([]);
  });
});

describe("with content", () => {
  it("counts projects by status and other collections", async () => {
    const a = admin.client;
    const ins = await a.from("projects").insert(
      [
        { slug: "p1", title: "Published one", status: "published" },
        { slug: "p2", title: "Published two", status: "published" },
        { slug: "p3", title: "Draft one", status: "draft" },
        { slug: "p4", title: "Archived one", status: "archived" },
      ],
      { defaultToNull: false },
    );
    expect(ins.error).toBeNull();
    const cat = await a.from("skill_categories").insert({ name: "Cat", slug: "cat" }).select().single();
    await a.from("skills").insert([{ category_id: cat.data!.id, name: "S1", slug: "s1" }, { category_id: cat.data!.id, name: "S2", slug: "s2" }], { defaultToNull: false });
    await a.from("experiences").insert({ company: "Acme", position: "Dev", start_date: "2024-01-01", is_current: true });
    await a.from("certificates").insert([{ name: "C1", issuer: "I" }, { name: "C2", issuer: "I" }]);
    await a.from("awards").insert({ title: "A1" });

    const d = await fetchDashboard(a);
    expect(d.counts.projects).toEqual({ total: 4, published: 2, draft: 1, archived: 1 });
    expect(d.counts).toMatchObject({ skills: 2, experiences: 1, certificates: 2, awards: 1, education: 0 });
  });

  it("module status moves empty → unpublished → published → changes", async () => {
    let d = await fetchDashboard(admin.client);
    expect(d.modules.projects.status).toBe("unpublished"); // has content, never published
    expect(d.modules.resume.status).toBe("empty");

    expect((await admin.client.rpc("publish_content", { p_modules: ["projects"] })).error).toBeNull();
    d = await fetchDashboard(admin.client);
    expect(d.modules.projects).toMatchObject({ status: "published", published_version: 1 });
    expect(d.modules.projects.published_at).not.toBeNull();

    await new Promise((r) => setTimeout(r, 20));
    await admin.client.from("projects").update({ title: "Edited" }).eq("slug", "p1");
    d = await fetchDashboard(admin.client);
    expect(d.modules.projects.status).toBe("changes");

    // Deleting also counts as a change (audit log based, so deletions are visible).
    await admin.client.rpc("publish_content", { p_modules: ["projects"] });
    expect((await fetchDashboard(admin.client)).modules.projects.status).toBe("published");
    await new Promise((r) => setTimeout(r, 20));
    await admin.client.from("projects").delete().eq("slug", "p4");
    expect((await fetchDashboard(admin.client)).modules.projects.status).toBe("changes");
  });

  it("singleton modules report content only once something is filled in", async () => {
    expect((await fetchDashboard(admin.client)).modules.profile.has_content).toBe(false);
    await admin.client.from("profiles").update({ full_name: "Someone" }).eq("id", true);
    expect((await fetchDashboard(admin.client)).modules.profile).toMatchObject({ has_content: true, status: "unpublished" });
  });
});

describe("recent activity", () => {
  it("lists the latest 10 changes, newest first, with admin email, content type and record name", async () => {
    const d = await fetchDashboard(admin.client);
    expect(d.activity).toHaveLength(10);
    const times = d.activity.map((r) => new Date(r.created_at).getTime());
    expect([...times].sort((x, y) => y - x)).toEqual(times);

    const latestProject = d.activity.find((r) => r.table_name === "projects" && r.action === "delete");
    expect(latestProject).toBeTruthy();
    expect(latestProject!.actor_email).toBe(admin.email);
    expect(latestProject!.record_name).toBe("Archived one");

    const named = d.activity.filter((r) => r.record_name);
    expect(named.length).toBeGreaterThan(0);
  });

  it("changes made with service_role (scripts/migrations) show no administrator", async () => {
    await svc.from("awards").insert({ title: "Script-made award" });
    const d = await fetchDashboard(admin.client);
    const row = d.activity.find((r) => r.record_name === "Script-made award");
    expect(row).toMatchObject({ actor_email: null, action: "insert", table_name: "awards" });
  });

  it("the response is a single RPC (no per-row requests needed)", async () => {
    // One call returns counts, 8 module statuses and activity together.
    const { data, error } = await admin.client.rpc("admin_dashboard");
    expect(error).toBeNull();
    expect(Object.keys(data as object).sort()).toEqual(["activity", "counts", "modules"]);
  });
});
