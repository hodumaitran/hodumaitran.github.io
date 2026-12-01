import { execSync } from "node:child_process";

export interface LocalEnv {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  secretKey: string;
  dbUrl: string;
  mailUrl: string;
}

let cached: LocalEnv | undefined;

/**
 * Connection details of the LOCAL Supabase stack, read from the CLI. Refuses
 * anything that is not a loopback address so these tests (which delete rows)
 * can never be pointed at a hosted project.
 */
export function localEnv(): LocalEnv {
  if (cached) return cached;
  let raw: string;
  try {
    raw = execSync("npx supabase status -o json", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    throw new Error("Local Supabase is not running. Start it with: npm run db:start");
  }
  const j = JSON.parse(raw.slice(raw.indexOf("{")));
  const host = new URL(j.API_URL).hostname;
  if (!["127.0.0.1", "localhost"].includes(host)) {
    throw new Error(`Refusing to run integration tests against non-local host ${host}`);
  }
  cached = {
    url: j.API_URL,
    anonKey: j.ANON_KEY,
    serviceRoleKey: j.SERVICE_ROLE_KEY,
    secretKey: j.SECRET_KEY,
    dbUrl: j.DB_URL,
    mailUrl: j.MAILPIT_URL ?? j.INBUCKET_URL,
  };
  return cached;
}
