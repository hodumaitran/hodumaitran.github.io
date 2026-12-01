import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { insertMedia, resetContent, serviceClient } from "../helpers/clients";

// Business rules must hold in the database itself (service_role bypasses RLS
// but never constraints), independent of any frontend validation.
const svc = serviceClient();

beforeAll(resetContent);
afterAll(resetContent);

describe("experience date rules", () => {
  const base = { company: "Acme", position: "Dev", start_date: "2024-01-01" };

  it("accepts a current job without an end date", async () => {
    const { error } = await svc.from("experiences").insert({ ...base, is_current: true });
    expect(error).toBeNull();
  });

  it("rejects a current job WITH an end date", async () => {
    const { error } = await svc.from("experiences").insert({ ...base, is_current: true, end_date: "2025-01-01" });
    expect(error?.code).toBe("23514");
  });

  it("rejects a finished job without an end date", async () => {
    const { error } = await svc.from("experiences").insert({ ...base, is_current: false });
    expect(error?.code).toBe("23514");
  });

  it("rejects end before start", async () => {
    const { error } = await svc.from("experiences").insert({ ...base, is_current: false, end_date: "2023-12-31" });
    expect(error?.code).toBe("23514");
  });

  it("accepts a valid finished range", async () => {
    const { error } = await svc.from("experiences").insert({ ...base, is_current: false, end_date: "2024-06-30" });
    expect(error).toBeNull();
  });
});

describe("other date rules", () => {
  it("education: end before start rejected", async () => {
    const { error } = await svc.from("education").insert({ institution: "U", start_date: "2024-01-01", end_date: "2023-01-01" });
    expect(error?.code).toBe("23514");
  });
  it("certificate: expiration before issue rejected", async () => {
    const { error } = await svc.from("certificates").insert({ name: "c", issuer: "i", issue_date: "2024-01-01", expiration_date: "2023-01-01" });
    expect(error?.code).toBe("23514");
  });
  it("project: end before start rejected", async () => {
    const { error } = await svc.from("projects").insert({ slug: "bad-dates", title: "t", start_date: "2024-05-01", end_date: "2024-01-01" });
    expect(error?.code).toBe("23514");
  });
});

describe("URL and slug safety", () => {
  const unsafe = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "//evil.example/x",
    "ftp://example.com/file",
    "https://exa mple.com",
    'https://example.com/"onmouseover="x',
  ];
  it.each(unsafe)("social_links.url rejects %s", async (url) => {
    const { error } = await svc.from("social_links").insert({ platform: "x", url });
    expect(error?.code).toBe("23514");
  });
  it.each(unsafe)("projects.live_url rejects %s", async (url) => {
    const { error } = await svc.from("projects").insert({ slug: "url-test", title: "t", live_url: url });
    expect(error?.code).toBe("23514");
  });
  it.each(["javascript:alert(1)", "data:text/html,x", "//evil.example"])("profile CTA rejects %s", async (url) => {
    const { error } = await svc.from("profiles").update({ primary_cta_url: url }).eq("id", true);
    expect(error?.code).toBe("23514");
  });
  it("profile CTA accepts https, mailto, tel, #anchor and /path", async () => {
    for (const url of ["https://example.com/cv", "mailto:a@b.co", "tel:+84 123 456 789", "#contact", "/about"]) {
      const { error } = await svc.from("profiles").update({ primary_cta_url: url }).eq("id", true);
      expect(error, url).toBeNull();
    }
  });
  it("rejects malformed slugs", async () => {
    for (const slug of ["Has Space", "UPPER", "-lead", "trail-", "a--b", "../etc", ""]) {
      const { error } = await svc.from("skill_categories").insert({ name: "n", slug });
      expect(error?.code, slug).toBe("23514");
    }
  });
});

describe("resume rules", () => {
  it("only one ACTIVE resume per language; different languages may coexist", async () => {
    const m1 = await insertMedia(svc, { mime_type: "application/pdf" });
    const m2 = await insertMedia(svc, { mime_type: "application/pdf" });
    const m3 = await insertMedia(svc, { mime_type: "application/pdf" });
    const a = await svc.from("resumes").insert({ title: "CV vi v1", language: "vi", version: 1, media_id: m1.id, is_active: true });
    expect(a.error).toBeNull();
    const dup = await svc.from("resumes").insert({ title: "CV vi v2", language: "vi", version: 2, media_id: m2.id, is_active: true });
    expect(dup.error?.code).toBe("23505");
    const en = await svc.from("resumes").insert({ title: "CV en", language: "en", version: 1, media_id: m3.id, is_active: true });
    expect(en.error).toBeNull();
  });

  it("an inactive replacement can be uploaded, then activated atomically", async () => {
    const m = await insertMedia(svc, { mime_type: "application/pdf" });
    const up = await svc.from("resumes").insert({ title: "CV vi v2", language: "vi", version: 2, media_id: m.id }).select().single();
    expect(up.error).toBeNull();
    // service_role has no JWT, so activate_resume (SECURITY INVOKER) works as plain SQL here.
    const act = await svc.rpc("activate_resume", { p_id: up.data!.id });
    expect(act.error).toBeNull();
    const rows = await svc.from("resumes").select("version,is_active").eq("language", "vi").order("version");
    expect(rows.data).toEqual([
      { version: 1, is_active: false },
      { version: 2, is_active: true },
    ]);
  });

  it("refuses to delete the active resume, allows deleting an inactive one", async () => {
    const active = await svc.from("resumes").select("id").eq("language", "vi").eq("is_active", true).single();
    const del = await svc.from("resumes").delete().eq("id", active.data!.id);
    expect(del.error?.code).toBe("23514");
    expect(del.error?.message).toMatch(/active resume/i);
    const inactive = await svc.from("resumes").select("id").eq("language", "vi").eq("is_active", false).single();
    expect((await svc.from("resumes").delete().eq("id", inactive.data!.id)).error).toBeNull();
  });

  it("requires the file to be a PDF", async () => {
    const img = await insertMedia(svc, { mime_type: "image/png" });
    const { error } = await svc.from("resumes").insert({ title: "bad", language: "fr", media_id: img.id });
    expect(error?.code).toBe("23514");
  });
});

describe("media rules", () => {
  it("rejects disallowed mime types, oversize files and unsafe names", async () => {
    const id = "11111111-1111-1111-1111-111111111111";
    const mk = (over: object) =>
      svc.from("media_assets").insert({ storage_path: `${id}.png`, mime_type: "image/png", size_bytes: 10, ...over });
    expect((await mk({ mime_type: "text/html" })).error?.code).toBe("23514");
    expect((await mk({ mime_type: "image/svg+xml" })).error?.code).toBe("23514");
    expect((await mk({ size_bytes: 5 * 1024 * 1024 + 1 })).error?.code).toBe("23514");
    expect((await mk({ size_bytes: 0 })).error?.code).toBe("23514");
    expect((await mk({ storage_path: "../../evil.png" })).error?.code).toBe("23514");
    expect((await mk({ storage_path: "shell.php" })).error?.code).toBe("23514");
    expect((await mk({ storage_path: `${id}.pdf` })).error?.code).toBe("23514"); // pdf name with png mime
  });

  it("refuses to delete media still referenced by working content (FK)", async () => {
    const m = await insertMedia(svc);
    await svc.from("projects").insert({ slug: "uses-media", title: "t", thumbnail_media_id: m.id });
    const del = await svc.from("media_assets").delete().eq("id", m.id);
    expect(del.error?.code).toBe("23503");
  });

  it("refuses to delete media referenced by the CURRENT published snapshot", async () => {
    const m = await insertMedia(svc, { published_at: new Date().toISOString() });
    // Fake-publish by writing a snapshot directly (service_role may; clients may not).
    await svc.from("content_snapshots").insert({
      module: "settings", version: 999, is_current: true,
      payload: { logo: { path: m.storage_path } },
    });
    const del = await svc.from("media_assets").delete().eq("id", m.id);
    expect(del.error?.code).toBe("23503");
    expect(del.error?.message).toMatch(/used by published content/);
    await svc.from("content_snapshots").delete().eq("version", 999);
    expect((await svc.from("media_assets").delete().eq("id", m.id)).error).toBeNull();
  });
});

describe("misc rules", () => {
  it("singleton tables cannot hold a second row", async () => {
    for (const t of ["profiles", "site_settings", "seo_settings", "about_sections"] as const) {
      const { error } = await svc.from(t).insert({ id: false });
      expect(error?.code, t).toBe("23514");
    }
  });
  it("a published project always gets a published_at", async () => {
    const { data, error } = await svc.from("projects").insert({ slug: "stamp-me", title: "t", status: "published" }).select().single();
    expect(error).toBeNull();
    expect(data!.published_at).not.toBeNull();
  });
  it("technology names are unique case-insensitively", async () => {
    await svc.from("technologies").insert({ name: "TypeScript", slug: "typescript" });
    const { error } = await svc.from("technologies").insert({ name: "typescript", slug: "typescript-2" });
    expect(error?.code).toBe("23505");
  });
  it("cannot delete a skill category that still has skills", async () => {
    const c = await svc.from("skill_categories").insert({ name: "Frontend", slug: "frontend" }).select().single();
    await svc.from("skills").insert({ category_id: c.data!.id, name: "React", slug: "react" });
    expect((await svc.from("skill_categories").delete().eq("id", c.data!.id)).error?.code).toBe("23503");
  });
  it("audit log and revisions record changes", async () => {
    const p = await svc.from("projects").insert({ slug: "audited", title: "v1" }).select().single();
    await svc.from("projects").update({ title: "v2" }).eq("id", p.data!.id);
    const audit = await svc.from("audit_logs").select("action,old_data,new_data").eq("record_id", p.data!.id).order("created_at");
    expect(audit.data!.map((a) => a.action)).toEqual(["insert", "update"]);
    expect(audit.data![1].old_data).toMatchObject({ title: "v1" });
    expect(audit.data![1].new_data).toMatchObject({ title: "v2" });
    const rev = await svc.from("content_revisions").select("data").eq("record_id", p.data!.id);
    expect(rev.data).toHaveLength(1);
    expect(rev.data![0].data).toMatchObject({ title: "v1" });
  });
});
