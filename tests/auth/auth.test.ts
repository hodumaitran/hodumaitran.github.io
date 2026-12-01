import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Database } from "../../src/cms/database.types";
import { anonClient, createUser, deleteUser, TEST_PASSWORD, type TestUser } from "../helpers/clients";
import { localEnv } from "../helpers/env";

// Real GoTrue (Supabase Auth) + real Postgres. No mocks.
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

/** A client with an inspectable, shared storage: models one browser profile. */
function browserProfile(store = new Map<string, string>()) {
  const e = localEnv();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  const client = createClient<Database>(e.url, e.anonKey, {
    auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, flowType: "pkce", storageKey: "t-auth" },
  });
  return { client, store };
}

describe("login", () => {
  it("valid administrator credentials sign in and are recognised as admin", async () => {
    const { client } = browserProfile();
    const { data, error } = await client.auth.signInWithPassword({ email: admin.email, password: TEST_PASSWORD });
    expect(error).toBeNull();
    expect(data.session?.access_token).toBeTruthy();
    expect((await client.rpc("is_admin")).data).toBe(true);
  });

  it("wrong password is rejected with the generic invalid-credentials error", async () => {
    const { data, error } = await anonClient().auth.signInWithPassword({ email: admin.email, password: "wrong-password-123" });
    expect(data.session).toBeNull();
    expect(error?.code).toBe("invalid_credentials");
  });

  it("unknown account gets the SAME error as a wrong password (no user enumeration)", async () => {
    const a = await anonClient().auth.signInWithPassword({ email: `nobody-${randomUUID()}@test.local`, password: "whatever-123456" });
    const b = await anonClient().auth.signInWithPassword({ email: admin.email, password: "wrong-password-123" });
    expect(a.error?.code).toBe("invalid_credentials");
    expect(a.error?.message).toBe(b.error?.message);
  });

  it("a valid NON-admin account can authenticate but is not an administrator", async () => {
    const { client } = browserProfile();
    const { error } = await client.auth.signInWithPassword({ email: member.email, password: TEST_PASSWORD });
    expect(error).toBeNull();
    expect((await client.rpc("is_admin")).data).toBe(false);
  });
});

describe("public registration is disabled", () => {
  it("anonymous sign-up is rejected and creates no user", async () => {
    const email = `signup-${randomUUID()}@test.local`;
    const { data, error } = await anonClient().auth.signUp({ email, password: "a-very-long-password-1" });
    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
    // Confirm via the admin API that no account was created.
    const e = localEnv();
    const res = await fetch(`${e.url}/auth/v1/admin/users?per_page=1000`, {
      headers: { apikey: e.serviceRoleKey, Authorization: `Bearer ${e.serviceRoleKey}` },
    });
    const body = (await res.json()) as { users: Array<{ email: string }> };
    expect(body.users.some((u) => u.email === email)).toBe(false);
  });

  it("anonymous sign-ins are disabled", async () => {
    const { error } = await anonClient().auth.signInAnonymously();
    expect(error).not.toBeNull();
  });

  it("weak passwords are rejected by policy (min 12 characters)", async () => {
    const { client } = browserProfile();
    await client.auth.signInWithPassword({ email: member.email, password: TEST_PASSWORD });
    const { error } = await client.auth.updateUser({ password: "short" });
    expect(error?.code).toBe("weak_password");
  });
});

describe("session persistence and logout", () => {
  it("a new client created from the same storage restores the session", async () => {
    const first = browserProfile();
    await first.client.auth.signInWithPassword({ email: admin.email, password: TEST_PASSWORD });
    expect(first.store.size).toBeGreaterThan(0);

    // "Page refresh": brand-new client instance, same persisted storage.
    const second = browserProfile(first.store);
    const { data } = await second.client.auth.getSession();
    expect(data.session?.user.id).toBe(admin.id);
    expect((await second.client.rpc("is_admin")).data).toBe(true);
  });

  it("logout clears the persisted session and revokes admin access", async () => {
    const p = browserProfile();
    await p.client.auth.signInWithPassword({ email: admin.email, password: TEST_PASSWORD });
    const token = (await p.client.auth.getSession()).data.session!.refresh_token;
    expect((await p.client.auth.signOut()).error).toBeNull();

    expect((await p.client.auth.getSession()).data.session).toBeNull();
    const reloaded = browserProfile(p.store);
    expect((await reloaded.client.auth.getSession()).data.session).toBeNull();
    expect((await reloaded.client.rpc("is_admin")).data).not.toBe(true);

    // The old refresh token is dead server-side too.
    const refreshed = await anonClient().auth.refreshSession({ refresh_token: token });
    expect(refreshed.error).not.toBeNull();
    expect(refreshed.data.session).toBeNull();
  });

  it("an admin session loses write access immediately after logout", async () => {
    const p = browserProfile();
    await p.client.auth.signInWithPassword({ email: admin.email, password: TEST_PASSWORD });
    expect((await p.client.from("project_categories").insert({ name: "Tmp", slug: `tmp-${randomUUID().slice(0, 6)}` }).select()).error).toBeNull();
    await p.client.auth.signOut();
    const { error } = await p.client.from("project_categories").insert({ name: "Tmp2", slug: "tmp-after-logout" });
    expect(error?.code).toBe("42501");
  });

  it("a tampered access token is rejected", async () => {
    const e = localEnv();
    const forged = admin.client.auth.getSession().then((s) => s.data.session!.access_token.slice(0, -4) + "AAAA");
    const c = createClient<Database>(e.url, e.anonKey, {
      global: { headers: { Authorization: `Bearer ${await forged}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await c.from("projects").select("id").limit(1);
    expect(error).not.toBeNull();
  });
});

describe("password reset (PKCE, via the local mail server)", () => {
  async function latestMailTo(address: string): Promise<{ text: string } | null> {
    const base = localEnv().mailUrl;
    for (let i = 0; i < 20; i++) {
      const list = (await (await fetch(`${base}/api/v1/messages`)).json()) as {
        messages: Array<{ ID: string; To: Array<{ Address: string }> }>;
      };
      const hit = list.messages.find((m) => m.To.some((t) => t.Address === address));
      if (hit) {
        const msg = (await (await fetch(`${base}/api/v1/message/${hit.ID}`)).json()) as { Text: string; HTML: string };
        return { text: `${msg.Text}\n${msg.HTML}` };
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    return null;
  }

  it("request -> email link -> new password works, old password stops working", async () => {
    const user = await createUser("admin");
    try {
      const { client, store } = browserProfile();
      const redirectTo = "http://127.0.0.1:5173/?cms=reset";
      const req = await client.auth.resetPasswordForEmail(user.email, { redirectTo });
      expect(req.error).toBeNull();

      const mail = await latestMailTo(user.email);
      expect(mail, "reset email should arrive").not.toBeNull();
      const link = mail!.text.match(/https?:\/\/[^\s"'<>]*\/auth\/v1\/verify[^\s"'<>]*/)?.[0]?.replace(/&amp;/g, "&");
      expect(link, "email should contain a verify link").toBeTruthy();

      // Following the link lands on our redirect URL with ?code=...
      const hop = await fetch(link!, { redirect: "manual" });
      expect([302, 303]).toContain(hop.status);
      const location = new URL(hop.headers.get("location")!);
      expect(location.origin + location.pathname).toBe("http://127.0.0.1:5173/");
      expect(location.searchParams.get("cms")).toBe("reset");
      const code = location.searchParams.get("code");
      expect(code).toBeTruthy();
      expect(location.hash).not.toContain("access_token"); // no tokens in the URL fragment

      const ex = await client.auth.exchangeCodeForSession(code!);
      expect(ex.error).toBeNull();
      const newPassword = "a-brand-new-passphrase-42";
      expect((await client.auth.updateUser({ password: newPassword })).error).toBeNull();
      await client.auth.signOut();
      expect(store.size).toBe(0);

      expect((await anonClient().auth.signInWithPassword({ email: user.email, password: user.password })).error).not.toBeNull();
      expect((await anonClient().auth.signInWithPassword({ email: user.email, password: newPassword })).error).toBeNull();

      // The one-time code cannot be replayed.
      const replay = browserProfile();
      expect((await replay.client.auth.exchangeCodeForSession(code!)).error).not.toBeNull();
    } finally {
      await deleteUser(user.id);
    }
  });

  it("an unknown email gets no error (no enumeration)", async () => {
    const { error } = await anonClient().auth.resetPasswordForEmail(`ghost-${randomUUID()}@test.local`, {
      redirectTo: "http://127.0.0.1:5173/?cms=reset",
    });
    expect(error).toBeNull();
  });

  it("a redirect URL outside the allow-list is not honoured", async () => {
    const user = await createUser("member");
    try {
      const { client } = browserProfile();
      await client.auth.resetPasswordForEmail(user.email, { redirectTo: "https://evil.example/steal" });
      const mail = await latestMailTo(user.email);
      const link = mail!.text.match(/https?:\/\/[^\s"'<>]*\/auth\/v1\/verify[^\s"'<>]*/)?.[0]?.replace(/&amp;/g, "&");
      const hop = await fetch(link!, { redirect: "manual" });
      expect(hop.headers.get("location") ?? "").not.toContain("evil.example");
    } finally {
      await deleteUser(user.id);
    }
  });
});
