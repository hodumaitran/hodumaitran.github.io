import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../cms/auth/AuthContext";
import { updatePassword } from "../../cms/auth/authService";
import { resetPasswordSchema, type ResetPasswordInput } from "../../cms/lib/validation";
import { Alert, AuthLayout, TextField, primaryButton } from "../components/AuthLayout";

/** Reached from the emailed link; supabase-js turns the ?code= into a recovery session. */
export function ResetPasswordPage() {
  const { state, logout } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  if (state.status === "loading") {
    return (
      <AuthLayout title="Set a new password">
        <p role="status" className="text-sm text-zinc-500">Verifying link…</p>
      </AuthLayout>
    );
  }

  if (state.status === "unavailable") {
    return (
      <AuthLayout title="Set a new password">
        <Alert kind="error">Cannot reach the CMS backend to verify the reset link. Please try again in a moment.</Alert>
      </AuthLayout>
    );
  }

  if (state.status !== "admin") {
    return (
      <AuthLayout title="Set a new password">
        <Alert kind="error">This reset link is invalid or has expired.</Alert>
        <p className="text-center text-sm">
          <Link to="/admin/forgot-password" className="text-zinc-600 underline hover:text-zinc-900">
            Request a new link
          </Link>
        </p>
      </AuthLayout>
    );
  }

  const onSubmit = async ({ password }: ResetPasswordInput) => {
    setFormError(null);
    const result = await updatePassword(password);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    // End the recovery session so the next login proves the new password.
    await logout();
    // Drop the one-time ?cms=reset marker so a refresh stays a normal admin URL.
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    navigate("/admin/login", { replace: true });
  };

  return (
    <AuthLayout title="Set a new password">
      {formError && <Alert kind="error">{formError}</Alert>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <TextField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          registration={register("password")}
        />
        <TextField
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          registration={register("confirm")}
        />
        <button type="submit" disabled={isSubmitting} className={primaryButton}>
          {isSubmitting ? "Saving…" : "Update password"}
        </button>
      </form>
    </AuthLayout>
  );
}
