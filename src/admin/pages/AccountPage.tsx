import { z } from "zod";
import { useAuth } from "../../cms/auth/AuthContext";
import { updatePassword } from "../../cms/auth/authService";
import { MIN_PASSWORD_LENGTH } from "../../cms/lib/validation";
import { Card, CardBody, CardHeader } from "../ui/Card";
import { Input } from "../ui/Input";
import { notify } from "../ui/toast";
import { PageHeader } from "../cms/PageHeader";
import { Form, FormActions, FormField } from "../cms/forms/Form";
import { FormSubmitError, useZodForm } from "../cms/forms/useZodForm";

const passwordSchema = z
  .object({
    password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`).max(128, "Password is too long"),
    confirm: z.string().min(1, "Confirm the new password"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

function ChangePasswordForm() {
  const form = useZodForm(passwordSchema, { password: "", confirm: "" });
  return (
    <Form
      form={form}
      onSubmit={async ({ password }) => {
        const result = await updatePassword(password);
        if (!result.ok) {
          // Supabase reports policy problems (weak/same password) as a message: show it on the field.
          throw new FormSubmitError(result.message, { password: result.message });
        }
        notify.success("Password updated");
      }}
    >
      <div className="grid max-w-sm gap-4 p-4">
        <FormField<z.infer<typeof passwordSchema>> name="password" label="New password" required description={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
          {(f) => <Input type="password" autoComplete="new-password" {...f.inputProps} />}
        </FormField>
        <FormField<z.infer<typeof passwordSchema>> name="confirm" label="Confirm new password" required>
          {(f) => <Input type="password" autoComplete="new-password" {...f.inputProps} />}
        </FormField>
      </div>
      <div className="border-t border-zinc-200 px-4 pb-1">
        <FormActions submitLabel="Update password" />
      </div>
    </Form>
  );
}

export function AccountPage() {
  const { state } = useAuth();
  const user = state.status === "admin" ? state.user : null;
  return (
    <>
      <PageHeader title="Account" description="Your administrator sign-in." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Sign-in details" />
          <CardBody>
            <dl className="m-0 grid grid-cols-[8rem_1fr] gap-y-2 text-[13px]">
              <dt className="text-zinc-600">Email</dt>
              <dd className="m-0 break-all font-medium text-zinc-900">{user?.email}</dd>
              <dt className="text-zinc-600">Role</dt>
              <dd className="m-0 text-zinc-900">Administrator</dd>
              <dt className="text-zinc-600">Last sign-in</dt>
              <dd className="m-0 text-zinc-900">{user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : "—"}</dd>
            </dl>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Change password" description="You stay signed in on this device." />
          <ChangePasswordForm />
        </Card>
      </div>
    </>
  );
}
