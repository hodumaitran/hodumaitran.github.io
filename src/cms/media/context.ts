import { supabase } from "../lib/supabase";
import type { MediaContext } from "./upload";

/** Media context for the running app (uses the public env configuration). */
export function appMediaContext(): MediaContext {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!supabase || !url || !anonKey) throw new Error("The CMS backend is not configured.");
  return { client: supabase, url, anonKey };
}
