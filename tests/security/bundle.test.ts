import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localEnv } from "../helpers/env";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("production bundle contains no secrets", () => {
  it("builds with public Supabase vars and leaks neither service_role nor secret keys", () => {
    const e = localEnv();
    const out = mkdtempSync(join(tmpdir(), "cms-dist-"));
    try {
      execSync(`npx vite build --outDir "${out}" --emptyOutDir`, {
        stdio: "ignore",
        env: {
          ...process.env,
          VITE_SUPABASE_URL: e.url,
          VITE_SUPABASE_ANON_KEY: e.anonKey,
          // Present in the build environment but NOT VITE_-prefixed: must never be inlined.
          SUPABASE_SERVICE_ROLE_KEY: e.serviceRoleKey,
          SERVICE_ROLE_KEY: e.serviceRoleKey,
        },
      });
      const files = walk(out).filter((f) => /\.(js|css|html|map|json)$/.test(f));
      expect(files.length).toBeGreaterThan(0);
      const all = files.map((f) => readFileSync(f, "utf8")).join("\n");

      // The public anon key is expected to be inlined (that is how it works)...
      expect(all).toContain(e.anonKey);
      // ...but never the privileged ones.
      expect(all).not.toContain(e.serviceRoleKey);
      expect(all).not.toContain(e.secretKey);
      expect(all).not.toMatch(/sb_secret_[A-Za-z0-9_-]{16,}/);

      // No embedded JWT may carry the service_role claim.
      for (const token of all.match(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g) ?? []) {
        const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
        expect(payload.role, "JWT role in bundle").not.toBe("service_role");
      }

      // Admin code is a separate lazy chunk: the entry chunk must not statically contain it.
      const entry = readFileSync(files.find((f) => /index-.*\.js$/.test(f) && f.includes("assets"))!, "utf8");
      expect(entry).not.toContain("portfolio-cms-auth");
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 180_000);
});
