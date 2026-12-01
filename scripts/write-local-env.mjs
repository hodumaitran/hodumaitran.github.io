// Writes the PUBLIC local Supabase settings to .env.development.local
// (git-ignored via *.local; only loaded by `vite` dev, never by `vite build`).
// The service_role key is intentionally never written to any file.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getLocalSupabase } from "./lib/local-supabase.mjs";

const file = ".env.development.local";
const { url, anonKey } = getLocalSupabase();
const updates = { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey };

const lines = existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/) : [];
for (const [key, value] of Object.entries(updates)) {
  const i = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
}
writeFileSync(file, lines.filter((l, i, a) => l || i < a.length - 1).join("\n") + "\n");
console.log(`Wrote ${Object.keys(updates).join(", ")} to ${file}`);
