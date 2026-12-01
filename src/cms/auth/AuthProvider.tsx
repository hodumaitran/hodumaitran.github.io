import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { checkAdmin, signOut } from "./authService";
import { AuthContext, type AuthState } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(
    isSupabaseConfigured ? { status: "loading" } : { status: "unconfigured" },
  );
  const manualLogout = useRef(false);
  const wasAdmin = useRef(false);

  const evaluate = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) {
      setState({ status: "signedOut" });
      return;
    }
    const check = await checkAdmin();
    if (check === "admin") {
      wasAdmin.current = true;
      setState({ status: "admin", user });
    } else if (check === "not_admin") {
      await supabase.auth.signOut();
      setState({ status: "signedOut", reason: "unauthorized" });
    } else {
      // Outage: keep the session, let the user retry. Never sign out on an unknown.
      setState({ status: "unavailable" });
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    // getSession() waits for the client to finish initialising, including a
    // PKCE ?code= exchange coming from a password-reset email.
    void evaluate();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        const expired = wasAdmin.current && !manualLogout.current;
        wasAdmin.current = false;
        manualLogout.current = false;
        setState({ status: "signedOut", reason: expired ? "expired" : undefined });
        return;
      }
      if (event === "SIGNED_IN" || event === "PASSWORD_RECOVERY" || event === "USER_UPDATED") {
        // Never await Supabase calls inside this callback (would deadlock the
        // auth lock); defer to the next tick.
        setTimeout(() => void evaluate(), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [evaluate]);

  const logout = useCallback(async () => {
    manualLogout.current = true;
    await signOut();
  }, []);

  return <AuthContext.Provider value={{ state, logout, retry: evaluate }}>{children}</AuthContext.Provider>;
}
