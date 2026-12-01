import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Primary / secondary actions, rendered right-aligned (wraps under the title on mobile). */
  actions?: ReactNode;
}

/** The single <h1> of each admin page. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold leading-tight text-zinc-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] text-zinc-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
