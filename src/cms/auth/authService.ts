import { supabase, type CmsClient } from "../lib/supabase";

export type ActionResult = { ok: true } | { ok: false; message: string };

const NOT_CONFIGURED: ActionResult = {
  ok: false,
  message: "The CMS backend is not configured (missing VITE_SUPABASE_* variables).",
};

/**
 * admin        - the database says this session is an administrator
 * not_admin    - the database answered and said NO (or there is no session)
 * unavailable  - we could not get an answer (network/API outage). This must
 *                NEVER be treated as "not an admin": an outage must not sign
 *                anyone out or mislabel them as unauthorised.
 */
export type AdminCheck = "admin" | "not_admin" | "unavailable";

/**
 * Asks the database whether the current session belongs to an administrator.
 * Authorization is decided by public.is_admin() in Postgres, never by
 * anything the browser claims about itself.
 */
/** PostgREST / Postgres codes that mean "the server answered and refused" (not an outage). */
const DENIED = new Set(["42501", "PGRST301", "PGRST303"]);

export async function checkAdmin(client: CmsClient | null = supabase): Promise<AdminCheck> {
  if (!client) return "unavailable";
  try {
    const { data, error } = await client.rpc("is_admin");
    if (error) return DENIED.has(error.code) ? "not_admin" : "unavailable";
    return data === true ? "admin" : "not_admin";
  } catch {
    return "unavailable";
  }
}

export async function signIn(email: string, password: string): Promise<ActionResult> {
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Same message for unknown user / wrong password: do not reveal which.
    const rateLimited = error.status === 429;
    return {
      ok: false,
      message: rateLimited
        ? "Too many attempts. Please wait a moment and try again."
        : "Invalid email or password.",
    };
  }
  const check = await checkAdmin();
  if (check === "unavailable") {
    await supabase.auth.signOut();
    return { ok: false, message: "Could not reach the CMS backend to verify your account. Please try again." };
  }
  if (check === "not_admin") {
    await supabase.auth.signOut();
    return { ok: false, message: "This account is not authorised to use the admin area." };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

/** Always reports success so account existence is not disclosed. */
export async function requestPasswordReset(email: string): Promise<ActionResult> {
  if (!supabase) return NOT_CONFIGURED;
  const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}?cms=reset`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error && error.status === 429) {
    return { ok: false, message: "Too many requests. Please wait a moment and try again." };
  }
  return { ok: true };
}

export async function updatePassword(newPassword: string): Promise<ActionResult> {
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
