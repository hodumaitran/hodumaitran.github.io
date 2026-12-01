import { describe, expect, it } from "vitest";
import { withPg } from "../helpers/clients";

// Catalog-level guarantees. These run against the real local Postgres.

describe("schema security posture", () => {
  it("has Row Level Security enabled on every public table", async () => {
    const rows = await withPg(async (c) =>
      (await c.query("select tablename, rowsecurity from pg_tables where schemaname = 'public'")).rows,
    );
    expect(rows.length).toBeGreaterThanOrEqual(30);
    const without = rows.filter((r) => !r.rowsecurity).map((r) => r.tablename);
    expect(without).toEqual([]);
  });

  it("has at least one policy on every public table (no accidental deny-all-by-omission)", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select t.tablename from pg_tables t
          where t.schemaname = 'public'
            and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename)`)
      ).rows,
    );
    expect(rows).toEqual([]);
  });

  it("grants the anon role nothing except SELECT on content_snapshots", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select table_name, privilege_type from information_schema.role_table_grants
          where table_schema = 'public' and grantee = 'anon'`)
      ).rows,
    );
    expect(rows).toEqual([{ table_name: "content_snapshots", privilege_type: "SELECT" }]);
  });

  it("gives authenticated users read-only access to the system tables", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select table_name, privilege_type from information_schema.role_table_grants
          where table_schema = 'public' and grantee = 'authenticated'
            and table_name in ('admin_users','content_snapshots','content_revisions','audit_logs')
            and privilege_type <> 'SELECT'`)
      ).rows,
    );
    expect(rows).toEqual([]);
  });

  it("exposes only the intended functions to anon", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.prorettype <> 'pg_catalog.trigger'::regtype
            and has_function_privilege('anon', p.oid, 'execute')
          order by 1`)
      ).rows.map((r) => r.proname),
    );
    // get_published_site is the public read API; the rest are pure validators
    // used by CHECK constraints.
    expect(rows).toEqual(["get_published_site", "is_http_url", "is_safe_link", "is_slug", "row_key"]);
  });

  it("pins search_path on every SECURITY DEFINER function", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.prosecdef
            and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%')`)
      ).rows,
    );
    expect(rows).toEqual([]);
  });

  it("never references user_metadata for authorization", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.prosrc ilike '%user_metadata%'`)
      ).rows,
    );
    expect(rows).toEqual([]);
    const pol = await withPg(async (c) =>
      (await c.query("select policyname from pg_policies where qual ilike '%user_metadata%' or with_check ilike '%user_metadata%'")).rows,
    );
    expect(pol).toEqual([]);
  });

  it("has an index for every foreign key column", async () => {
    const rows = await withPg(async (c) =>
      (
        await c.query(`
          select con.conrelid::regclass::text as tbl, a.attname as col
          from pg_constraint con
          join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
          where con.contype = 'f' and con.connamespace = 'public'::regnamespace
            and not exists (
              select 1 from pg_index i
              where i.indrelid = con.conrelid and i.indkey[0] = con.conkey[1])`)
      ).rows,
    );
    expect(rows).toEqual([]);
  });
});
