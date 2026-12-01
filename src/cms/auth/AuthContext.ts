import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export type SignedOutReason = "expired" | "unauthorized";

export type AuthState =
  | { status: "unconfigured" }
  | { status: "loading" }
  /** Signed in, but the backend could not be reached to confirm admin rights. The session is kept. */
  | { status: "unavailable" }
  | { status: "signedOut"; reason?: SignedOutReason }
  | { status: "admin"; user: User };

export interface AuthContextValue {
  state: AuthState;
  /** Explicit, user-initiated logout (does not show the "expired" notice). */
  logout: () => Promise<void>;
  /** Re-check the session / admin rights (used after an outage). */
  retry: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
