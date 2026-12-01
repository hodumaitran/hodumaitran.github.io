import { useMemo, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Checkbox } from "../ui/Toggles";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Misc";
import { cn } from "../ui/cn";
import { EmptyState, ErrorState } from "./States";
import { Pagination } from "./TableControls";

export interface SortState {
  id: string;
  dir: "asc" | "desc";
}

export interface Column<T> {
  id: string;
  header: ReactNode;
  /** Plain-text header used for aria-labels when `header` is not a string. */
  headerLabel?: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  /** Value used for client-side sorting (see useClientTable). */
  sortValue?: (row: T) => string | number | boolean | null | undefined;
  align?: "left" | "right";
  className?: string;
  /** Hide this column below a breakpoint (it stays available in the row actions / details). */
  hideBelow?: "sm" | "md" | "lg";
}

export interface DataTableProps<T> {
  /** Accessible name of the table (required). */
  caption: string;
  columns: Column<T>[];
  /** undefined while the first load is in flight */
  data: T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  /** Error to display instead of rows */
  error?: unknown;
  onRetry?: () => void;
  emptyState?: ReactNode;
  sort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  selectable?: boolean;
  selectedIds?: ReadonlySet<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  rowActions?: (row: T) => ReactNode;
  bulkActions?: (selectedIds: string[]) => ReactNode;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
  };
  skeletonRows?: number;
}

const HIDE: Record<NonNullable<Column<unknown>["hideBelow"]>, string> = {
  sm: "max-sm:hidden",
  md: "max-md:hidden",
  lg: "max-lg:hidden",
};

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [role="checkbox"]:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Generic, presentation-only table. It never fetches, filters or sorts by
 * itself: sorting/paging are controlled by the parent (server-side) or by
 * useClientTable (client-side). No project-specific logic lives here.
 *
 * Keyboard: Tab through controls; ArrowUp/ArrowDown on a row control moves to
 * the same control in the previous/next row; the scroll region is focusable.
 */
export function DataTable<T>({
  caption,
  columns,
  data,
  getRowId,
  loading,
  error,
  onRetry,
  emptyState,
  sort,
  onSortChange,
  selectable,
  selectedIds,
  onSelectionChange,
  rowActions,
  bulkActions,
  pagination,
  skeletonRows = 5,
}: DataTableProps<T>) {
  const selected = selectedIds ?? new Set<string>();
  const rows = useMemo(() => data ?? [], [data]);
  const rowIds = useMemo(() => rows.map(getRowId), [rows, getRowId]);
  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.has(id));
  const someSelected = rowIds.some((id) => selected.has(id));
  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);
  const showSkeleton = loading || (data === undefined && !error);

  const toggleAll = () => {
    const next = new Set(selected);
    if (allSelected) rowIds.forEach((id) => next.delete(id));
    else rowIds.forEach((id) => next.add(id));
    onSelectionChange?.(next);
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange?.(next);
  };

  const nextSort = (col: Column<T>) => {
    if (!onSortChange) return;
    if (sort?.id !== col.id) onSortChange({ id: col.id, dir: "asc" });
    else if (sort.dir === "asc") onSortChange({ id: col.id, dir: "desc" });
    else onSortChange(null);
  };

  const onBodyKeyDown = (e: KeyboardEvent<HTMLTableSectionElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const target = e.target as HTMLElement;
    if (target.matches("input[type=text], input[type=search], textarea")) return;
    const row = target.closest("tr");
    if (!row) return;
    const controls = Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE));
    const idx = controls.indexOf(target);
    if (idx < 0) return;
    const sibling = (e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling) as HTMLElement | null;
    const next = sibling?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!next || next.length === 0) return;
    e.preventDefault();
    next[Math.min(idx, next.length - 1)].focus();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      {selectable && bulkActions && selected.size > 0 && (
        <div role="region" aria-label="Bulk actions" className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-accent-soft px-3 py-2 text-[13px]">
          <span className="font-medium text-zinc-900">{selected.size} selected</span>
          {bulkActions(Array.from(selected))}
          <Button size="sm" variant="ghost" onClick={() => onSelectionChange?.(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      {showSkeleton && (
        <span role="status" className="sr-only">
          Loading {caption}…
        </span>
      )}

      <div role="region" aria-label={`${caption} (scrollable)`} tabIndex={0} className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-left text-[13px]" aria-busy={showSkeleton || undefined}>
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-600">
            <tr>
              {selectable && (
                <th scope="col" className="w-10 px-3 py-2">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    onCheckedChange={toggleAll}
                    disabled={rowIds.length === 0}
                  />
                </th>
              )}
              {columns.map((col) => {
                const active = sort?.id === col.id;
                const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : col.sortable ? "none" : undefined;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn("px-3 py-2 font-medium", col.align === "right" && "text-right", col.hideBelow && HIDE[col.hideBelow])}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => nextSort(col)}
                        className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-zinc-900"
                      >
                        {col.header}
                        {active ? (
                          sort.dir === "asc" ? <ArrowUp aria-hidden className="h-3 w-3" /> : <ArrowDown aria-hidden className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown aria-hidden className="h-3 w-3 text-zinc-500" />
                        )}
                        <span className="sr-only">
                          {active ? `, sorted ${sort.dir === "asc" ? "ascending" : "descending"}. Activate to change.` : ", activate to sort"}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
              {rowActions && (
                <th scope="col" className="w-px px-3 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody onKeyDown={onBodyKeyDown} className="divide-y divide-zinc-200">
            {showSkeleton &&
              Array.from({ length: skeletonRows }, (_, i) => (
                <tr key={`sk-${i}`} aria-hidden>
                  {Array.from({ length: colCount }, (_, c) => (
                    <td key={c} className="px-3 py-2.5">
                      <Skeleton className="h-4" />
                    </td>
                  ))}
                </tr>
              ))}

            {!showSkeleton && error !== undefined && error !== null && (
              <tr>
                <td colSpan={colCount}>
                  <ErrorState headingLevel={3} message={error instanceof Error ? error.message : String(error)} onRetry={onRetry} />
                </td>
              </tr>
            )}

            {!showSkeleton && !error && rows.length === 0 && (
              <tr>
                <td colSpan={colCount}>{emptyState ?? <EmptyState headingLevel={3} title="Nothing here yet" />}</td>
              </tr>
            )}

            {!showSkeleton &&
              !error &&
              rows.map((row) => {
                const id = getRowId(row);
                const isSelected = selected.has(id);
                return (
                  <tr key={id} aria-selected={selectable ? isSelected : undefined} className={cn("hover:bg-zinc-50", isSelected && "bg-accent-soft/60")}>
                    {selectable && (
                      <td className="px-3 py-2">
                        <Checkbox aria-label={`Select row ${id}`} checked={isSelected} onCheckedChange={() => toggleOne(id)} />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.id} className={cn("px-3 py-2 align-middle", col.align === "right" && "text-right", col.hideBelow && HIDE[col.hideBelow], col.className)}>
                        {col.cell(row)}
                      </td>
                    ))}
                    {rowActions && <td className="px-3 py-1.5 text-right">{rowActions(row)}</td>}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {pagination && !error && (
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={pagination.onPageChange}
          onPageSizeChange={pagination.onPageSizeChange}
        />
      )}
    </div>
  );
}
