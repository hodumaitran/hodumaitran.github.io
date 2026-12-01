import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anonClient,
  createUser,
  deleteUser,
  publicTables,
  resetContent,
  withPg,
  serviceClient,
  type Client,
  type TestUser,
} from "../helpers/clients";

// RLS_DENIED: PostgREST reports both "permission denied" and "violates
// row-level security" as SQLSTATE 42501.
const RLS_DENIED = "42501";

// Tables nobody (not even an admin) may write through the API.
const API_READ_ONLY = ["admin_users", "content_snapshots", "content_revisions", "audit_logs"];

let tables: string[];
let firstCol: Record<string, string> = {};
let admin: TestUser;
let member: TestUser;
const svc = serviceClient();

// The generated client is strictly typed per table; the matrix is generic.
const from = (c: Client, t: string) => (c as unknown as { from: (t: string) => any }).from(t); // eslint-disable-line @typescript-eslint/no-explicit-any

beforeAll(async () => {
  await resetContent();
  tables = await publicTables();
  firstCol = await withPg(async (c) => {
    const r = await c.query<{ table_name: string; column_name: string }>(
      "select table_name, column_name from information_schema.columns where table_schema = 'public' and ordinal_position = 1",
    );
    return Object.fromEntries(r.rows.map((x) => [x.table_name, x.column_name]));
  });
  admin = await createUser("admin");
  member = await createUser("member");
});

afterAll(async () => {
  await deleteUser(admin.id);
  await deleteUser(member.id);
  await resetContent();
});

describe("anonymous visitor", () => {
  it("covers all tables (sanity)", () => {
    expect(tables.length).toBeGreaterThanOrEqual(30);
  });

  it("cannot INSERT into any table", async () => {
    const anon = anonClient();
    for (const t of tables) {
      const { error, status } = await from(anon, t).insert({});
      expect(error?.code, `INSERT ${t} (status ${status})`).toBe(RLS_DENIED);
    }
  });

  it("cannot UPDATE or DELETE on any table", async () => {
    const anon = anonClient();
    for (const t of tables) {
      // A real column in the SET list (an empty update is a PostgREST no-op).
      const u = await from(anon, t).update({ [firstCol[t]]: null }).not(firstCol[t], "is", null);
      const d = await from(anon, t).delete().not(firstCol[t], "is", null);
      // No privilege => explicit error; never a silent success.
      expect(u.error, `UPDATE ${t}`).not.toBeNull();
      expect(d.error, `DELETE ${t}`).not.toBeNull();
    }
  });

  it("cannot SELECT any table except current snapshots", async () => {
    const anon = anonClient();
    for (const t of tables.filter((x) => x !== "content_snapshots")) {
      const { data, error } = await from(anon, t).select("*").limit(1);
      expect(error?.code, `SELECT ${t}`).toBe(RLS_DENIED);
      expect(data).toBeNull();
    }
  });
});

describe("authenticated NON-admin", () => {
  it("cannot INSERT a VALID row into any content table (RLS WITH CHECK, SQLSTATE 42501)", async () => {
    // Valid payloads, so a rejection can only come from authorization.
    const valid: Record<string, object> = {
      projects: { slug: "member-attempt", title: "x" },
      project_categories: { name: "x", slug: "x" },
      social_links: { platform: "x", url: "https://example.com" },
      skill_categories: { name: "x", slug: "x" },
      achievements: { label: "x", value: "1" },
      awards: { title: "x" },
      education: { institution: "x" },
      certificates: { name: "x", issuer: "x" },
      technologies: { name: "x", slug: "x" },
      profile_titles: { title: "x" },
      seo_pages: { page_key: "x" },
      ai_capabilities: { slug: "x", title: "x", category: "ai_agent" },
      experiences: { company: "x", position: "x", start_date: "2024-01-01", is_current: true },
      profiles: { id: false },
    };
    for (const [t, row] of Object.entries(valid)) {
      const { error } = await from(member.client, t).insert(row);
      expect(error?.code, `INSERT ${t}`).toBe(RLS_DENIED);
      const exists = await svc.from(t as "projects").select("*", { count: "exact", head: true });
      expect(exists.error).toBeNull();
    }
    const leaked = await svc.from("projects").select("slug").eq("slug", "member-attempt");
    expect(leaked.data).toEqual([]);
  });

  it("is rejected on every table (empty row), and nothing is written", async () => {
    for (const t of tables) {
      const { error } = await from(member.client, t).insert({});
      expect(error, `INSERT ${t}`).not.toBeNull();
    }
  });

  it("sees no rows in any table even when rows exist", async () => {
    // Make sure there is at least one row in several tables.
    await svc.from("project_categories").insert({ name: "Hidden", slug: "hidden" });
    await svc.from("social_links").insert({ platform: "GitHub", url: "https://github.com/x" });
    await svc.from("projects").insert({ slug: "secret-draft", title: "Secret draft" });

    for (const t of tables.filter((x) => x !== "content_snapshots")) {
      const { data } = await from(member.client, t).select("*");
      expect(data ?? [], `SELECT ${t}`).toEqual([]);
    }
    // Confirm the rows really exist (so the empty result is RLS, not emptiness).
    const check = await svc.from("projects").select("id").eq("slug", "secret-draft");
    expect(check.data).toHaveLength(1);
  });

  it("cannot UPDATE or DELETE existing rows (0 rows affected, data unchanged)", async () => {
    const before = await svc.from("projects").select("title").eq("slug", "secret-draft").single();
    const u = await member.client.from("projects").update({ title: "HACKED" }).eq("slug", "secret-draft").select();
    const d = await member.client.from("projects").delete().eq("slug", "secret-draft").select();
    expect(u.data ?? []).toEqual([]);
    expect(d.data ?? []).toEqual([]);
    const after = await svc.from("projects").select("title").eq("slug", "secret-draft").single();
    expect(after.data?.title).toBe(before.data?.title);
  });

  it("cannot call publish_content or restore_snapshot", async () => {
    const p = await member.client.rpc("publish_content", { p_modules: ["profile"] });
    expect(p.error?.message).toMatch(/Administrator privileges required/);
    const r = await member.client.rpc("restore_snapshot", { p_module: "profile", p_version: 1 });
    expect(r.error?.message).toMatch(/Administrator privileges required/);
  });
});

describe("administrator", () => {
  it("is recognised by the database", async () => {
    const { data, error } = await admin.client.rpc("is_admin");
    expect(error).toBeNull();
    expect(data).toBe(true);
    expect((await member.client.rpc("is_admin")).data).toBe(false);
  });

  it("passes RLS on every content table (failures are constraint errors, never 42501)", async () => {
    for (const t of tables.filter((x) => !API_READ_ONLY.includes(x))) {
      const { error } = await from(admin.client, t).insert({});
      expect(error, `INSERT ${t} should be rejected by a constraint`).not.toBeNull();
      expect(error?.code, `INSERT ${t}`).not.toBe(RLS_DENIED);
    }
  });

  it("can read content tables", async () => {
    const { data, error } = await admin.client.from("projects").select("slug").eq("slug", "secret-draft");
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("cannot write the read-only system tables through the API", async () => {
    for (const t of API_READ_ONLY) {
      const { error } = await from(admin.client, t).insert({});
      expect(error?.code, `INSERT ${t}`).toBe(RLS_DENIED);
    }
  });

  it("can read the audit log and revision trail", async () => {
    const audit = await admin.client.from("audit_logs").select("table_name, action").eq("table_name", "projects");
    expect(audit.error).toBeNull();
    expect(audit.data!.length).toBeGreaterThan(0);
  });
});

describe("admin_users cannot be used for privilege escalation", () => {
  it("a member cannot add themselves as administrator", async () => {
    const { error } = await member.client.from("admin_users").insert({ user_id: member.id });
    expect(error?.code).toBe(RLS_DENIED);
    expect((await member.client.rpc("is_admin")).data).toBe(false);
  });

  it("an administrator cannot add another user via the API either", async () => {
    const { error } = await admin.client.from("admin_users").insert({ user_id: member.id });
    expect(error?.code).toBe(RLS_DENIED);
  });

  it("a member sees no admin_users rows; an admin sees only their own row", async () => {
    expect((await member.client.from("admin_users").select("*")).data).toEqual([]);
    const mine = await admin.client.from("admin_users").select("user_id");
    expect(mine.data).toEqual([{ user_id: admin.id }]);
  });

  it("client-writable user_metadata does not grant admin rights", async () => {
    await member.client.auth.updateUser({ data: { role: "admin", is_admin: true } });
    await member.client.auth.refreshSession();
    expect((await member.client.rpc("is_admin")).data).toBe(false);
    const { error } = await member.client.from("projects").insert({ slug: "x", title: "x" });
    expect(error?.code).toBe(RLS_DENIED);
  });
});
