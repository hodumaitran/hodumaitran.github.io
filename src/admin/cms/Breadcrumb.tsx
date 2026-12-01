import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  /** Omit for non-navigable items (groups) and for the current page. */
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px] text-zinc-600">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className={`flex min-w-0 items-center gap-1 ${last ? "" : "max-sm:hidden"}`}>
              {item.to && !last ? (
                <Link to={item.to} className="truncate rounded-sm hover:text-zinc-900 hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span className={`truncate ${last ? "font-medium text-zinc-900" : ""}`} aria-current={last ? "page" : undefined}>
                  {item.label}
                </span>
              )}
              {!last && <ChevronRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-zinc-500" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
