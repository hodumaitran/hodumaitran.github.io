import { describe, expect, it } from "vitest";
import { assertPublicKey } from "../../src/cms/lib/supabase";
import { loginSchema, resetPasswordSchema } from "../../src/cms/lib/validation";
import { localEnv } from "../helpers/env";

const b64url = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (role: string) => `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ role })}.sig`;

describe("assertPublicKey (frontend guard against shipping a privileged key)", () => {
  it("rejects a service_role JWT", () => {
    expect(() => assertPublicKey(jwt("service_role"))).toThrow(/service_role/);
  });
  it("rejects a real local service_role key", () => {
    expect(() => assertPublicKey(localEnv().serviceRoleKey)).toThrow(/service_role/);
  });
  it("rejects sb_secret_ keys", () => {
    expect(() => assertPublicKey(localEnv().secretKey)).toThrow(/secret key/);
    expect(() => assertPublicKey("sb_secret_abc")).toThrow();
  });
  it("accepts anon JWTs and publishable keys", () => {
    expect(() => assertPublicKey(jwt("anon"))).not.toThrow();
    expect(() => assertPublicKey(localEnv().anonKey)).not.toThrow();
    expect(() => assertPublicKey("sb_publishable_abc")).not.toThrow();
  });
});

describe("form schemas", () => {
  it("login requires a valid email and a password", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: " a@b.co ", password: "x" }).success).toBe(true);
  });
  it("reset requires 12+ chars and matching confirmation", () => {
    expect(resetPasswordSchema.safeParse({ password: "short", confirm: "short" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "long-enough-pw-1", confirm: "different-pw-123" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "long-enough-pw-1", confirm: "long-enough-pw-1" }).success).toBe(true);
  });
});
