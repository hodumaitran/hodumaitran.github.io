import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../cms/auth/AuthContext";
import { signIn } from "../../cms/auth/authService";
import { loginSchema, type LoginInput } from "../../cms/lib/validation";
import { Alert, AuthLayout, TextField, primaryButton } from "../components/AuthLayout";

export function LoginPage() {
  const { state } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/admin/dashboard";
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (state.status === "admin") return <Navigate to={from} replace />;

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    const result = await signIn(values.email, values.password);
    if (!result.ok) setFormError(result.message);
    // On success the auth provider flips to "admin" and we redirect above.
  };

  return (
    <AuthLayout title="Sign in">
      {state.status === "unconfigured" && (
        <Alert kind="error">
          The CMS backend is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).
        </Alert>
      )}
      {state.status === "unavailable" && (
        <Alert kind="error">Cannot reach the CMS backend. Please try again in a moment.</Alert>
      )}
      {state.status === "signedOut" && state.reason === "expired" && (
        <Alert kind="info">Your session has expired. Please sign in again.</Alert>
      )}
      {state.status === "signedOut" && state.reason === "unauthorized" && (
        <Alert kind="error">This account is not authorised to use the admin area.</Alert>
      )}
      {formError && <Alert kind="error">{formError}</Alert>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          registration={register("email")}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          registration={register("password")}
        />
        <button type="submit" disabled={isSubmitting || state.status === "unconfigured"} className={primaryButton}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link to="/admin/forgot-password" className="text-zinc-600 underline hover:text-zinc-900">
          Forgot password?
        </Link>
      </p>
    </AuthLayout>
  );
}
