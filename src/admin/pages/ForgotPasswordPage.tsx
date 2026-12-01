import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { requestPasswordReset } from "../../cms/auth/authService";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../../cms/lib/validation";
import { Alert, AuthLayout, TextField, primaryButton } from "../components/AuthLayout";

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async ({ email }: ForgotPasswordInput) => {
    setFormError(null);
    const result = await requestPasswordReset(email);
    if (result.ok) setSent(true);
    else setFormError(result.message);
  };

  return (
    <AuthLayout title="Reset password">
      {sent ? (
        <Alert kind="info">If an account exists for that email, a reset link has been sent.</Alert>
      ) : (
        <>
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
            <button type="submit" disabled={isSubmitting} className={primaryButton}>
              {isSubmitting ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/admin/login" className="text-zinc-600 underline hover:text-zinc-900">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
