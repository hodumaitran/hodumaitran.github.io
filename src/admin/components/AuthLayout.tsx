import type { ReactNode } from "react";
import { Input } from "../ui/Input";

/** Centered card used by login / forgot / reset screens (outside the admin shell). */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-xs font-bold text-white">
            P
          </span>
          Portfolio CMS
        </p>
        <h1 className="mb-4 text-lg font-semibold text-zinc-900">{title}</h1>
        <div className="rounded-lg border border-zinc-200 bg-white p-5">{children}</div>
      </div>
    </main>
  );
}

export function TextField(props: {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  registration: object;
}) {
  const { id, label, type = "text", autoComplete, error, registration } = props;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-zinc-900">
        {label}
      </label>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...registration}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const primaryButton =
  "inline-flex h-8 w-full items-center justify-center rounded-md border border-accent bg-accent px-3 text-[13px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export function Alert({ kind, children }: { kind: "error" | "info"; children: ReactNode }) {
  const style = kind === "error" ? "border-danger/30 bg-danger-soft text-danger" : "border-zinc-300 bg-zinc-50 text-zinc-800";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`mb-4 rounded-md border px-3 py-2 text-[13px] ${style}`}>
      {children}
    </p>
  );
}
