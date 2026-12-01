// Reads connection details of the LOCAL Supabase stack from the CLI.
// Local-only helper: these values come from `supabase status`, never from files.
import { execSync } from "node:child_process";

export function getLocalSupabase() {
  let raw;
  try {
    raw = execSync("npx supabase status -o json", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    throw new Error(
      "Local Supabase is not running. Start it with: npm run db:start",
    );
  }
  const json = JSON.parse(raw.slice(raw.indexOf("{")));
  return {
    url: json.API_URL,
    anonKey: json.ANON_KEY,
    serviceRoleKey: json.SERVICE_ROLE_KEY,
    dbUrl: json.DB_URL,
    mailUrl: json.MAILPIT_URL ?? json.INBUCKET_URL,
  };
}
