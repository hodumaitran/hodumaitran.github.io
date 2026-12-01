import { useId, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

/** Controlled search box. Debounce in the consumer (see useDebouncedValue) for server queries. */
export function SearchInput({
  value,
  onValueChange,
  label = "Search",
  placeholder = "Search…",
}: {
  value: string;
  onValueChange: (v: string) => void;
  label?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="relative w-full min-w-40 sm:w-64">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
      <Input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        className="pl-8 pr-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onValueChange("")}
          className="absolute right-1.5 top-1.5 rounded-sm p-0.5 text-zinc-600 hover:bg-zinc-100"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

const ALL = "__all__";

export interface FilterOption {
  value: string;
  label: string;
}

/** "All" + options select. `value` of "" means no filter. */
export function FilterDropdown({
  label,
  value,
  onValueChange,
  options,
  allLabel = "All",
}: {
  label: string;
  value: string;
  onValueChange: (v: string) => void;
  options: FilterOption[];
  allLabel?: string;
}) {
  return (
    <Select
      aria-label={label}
      className="w-auto min-w-36"
      value={value === "" ? ALL : value}
      onValueChange={(v) => onValueChange(v === ALL ? "" : v)}
      options={[{ value: ALL, label: `${label}: ${allLabel}` }, ...options.map((o) => ({ value: o.value, label: `${label}: ${o.label}` }))]}
    />
  );
}

/** Layout shell: filters on the left, actions on the right; wraps on small screens. */
export function TableToolbar({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-3 py-2 text-xs text-zinc-600">
      <p aria-live="polite">
        {total === 0 ? "No results" : `Showing ${first}–${last} of ${total}`}
      </p>
      <div className="flex items-center gap-2">
        {onPageSizeChange && (
          <Select
            aria-label="Rows per page"
            className="w-24"
            value={String(pageSize)}
            onValueChange={(v) => onPageSizeChange(Number(v))}
            options={pageSizeOptions.map((n) => ({ value: String(n), label: `${n} / page` }))}
          />
        )}
        <Button size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
          Previous
        </Button>
        <span aria-current="page" className="tabular-nums">
          Page {page} of {pages}
        </span>
        <Button size="sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
          Next
        </Button>
      </div>
    </nav>
  );
}
