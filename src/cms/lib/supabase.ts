import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";

/**
 * Refuses privileged keys. A service_role / secret key must never be shipped
 * to a browser: it bypasses Row Level Security entirely.
 */
export function assertPublicKey(key: string): void {
  if (key.startsWith("sb_secret_")) {
    throw new Error("VITE_SUPABASE_ANON_KEY holds a secret key. Use the public anon/publishable key.");
  }
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.role === "service_role") {
        throw new Error("VITE_SUPABASE_ANON_KEY holds a service_role key. Use the public anon key.");
      }
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("VITE_")) throw e;
      // not a decodable JWT: leave validation to the server
    }
  }
}

export type CmsClient = SupabaseClient<Database>;

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

function create(): CmsClient | null {
  if (!url || !key) return null;
  assertPublicKey(key);
  return createClient<Database>(url, key, {
    auth: {
      flowType: "pkce", // password-reset links return ?code=..., never tokens in the URL hash
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "portfolio-cms-auth",
    },
  });
}

/** Typed browser client, or null when the public env vars are not set. */
export const supabase: CmsClient | null = create();
