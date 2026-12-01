import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { anonClient, createUser, deleteUser, type TestUser } from "../helpers/clients";
import { localEnv } from "../helpers/env";
import { checkAdmin } from "../../src/cms/auth/authService";
import type { CmsClient } from "../../src/cms/lib/supabase";

// Regression: a backend outage used to be treated as "not an administrator",
// which signed the user out and told them they were unauthorised.
let admin: TestUser;
let member: TestUser;

beforeAll(async () => {
  admin = await createUser("admin");
  member = await createUser("member");
});
afterAll(async () => {
  await deleteUser(admin.id);
  await deleteUser(member.id);
});

describe("checkAdmin (real backend)", () => {
  it("administrator → admin", async () => {
    expect(await checkAdmin(admin.client as CmsClient)).toBe("admin");
  });

  it("signed-in non-admin → not_admin (the database answered NO)", async () => {
    expect(await checkAdmin(member.client as CmsClient)).toBe("not_admin");
  });

  it("anonymous / no valid session → not_admin (permission denied is an answer, not an outage)", async () => {
    expect(await checkAdmin(anonClient() as CmsClient)).toBe("not_admin");
  });

  it("an unreachable backend → unavailable (never 'not_admin')", async () => {
    const dead = createClient("http://127.0.0.1:1", localEnv().anonKey, { auth: { persistSession: false } });
    expect(await checkAdmin(dead as unknown as CmsClient)).toBe("unavailable");
  });

  it("a missing client → unavailable", async () => {
    expect(await checkAdmin(null)).toBe("unavailable");
  });
});
