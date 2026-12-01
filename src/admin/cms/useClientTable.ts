import { useMemo, useState } from "react";
import type { Column, SortState } from "./DataTable";

export interface ClientTableOptions<T> {
  columns: Column<T>[];
  /** Text searched (case-insensitive, diacritic-insensitive) */
  getSearchText?: (row: T) => string;
  /** Named filters: value "" means "no filter". */
  filters?: Record<string, (row: T, value: string) => boolean>;
  initialSort?: SortState | null;
  pageSize?: number;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Compares two non-null values. */
function compare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true });
}

/**
 * Client-side search + filter + sort + pagination for small datasets.
 * Server-backed modules skip this hook and pass their own page of rows.
 */
export function useClientTable<T>(data: T[] | undefined, opts: ClientTableOptions<T>) {
  const { columns, getSearchText, filters, initialSort = null } = opts;
  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState | null>(initialSort);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(opts.pageSize ?? 10);

  const processed = useMemo(() => {
    let rows = data ?? [];
    const q = fold(search.trim());
    if (q && getSearchText) rows = rows.filter((r) => fold(getSearchText(r)).includes(q));
    for (const [name, value] of Object.entries(filterValues)) {
      const fn = filters?.[name];
      if (value && fn) rows = rows.filter((r) => fn(r, value));
    }
    if (sort) {
      const col = columns.find((c) => c.id === sort.id);
      if (col?.sortValue) {
        const sv = col.sortValue;
        const dir = sort.dir === "asc" ? 1 : -1;
        // Empty values (null/undefined) always sort LAST, in both directions.
        rows = [...rows].sort((a, b) => {
          const x = sv(a);
          const y = sv(b);
          if (x == null && y == null) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return dir * compare(x, y);
        });
      }
    }
    return rows;
  }, [data, search, filterValues, sort, columns, getSearchText, filters]);

  const pages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, pages);
  const pageRows = processed.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    rows: pageRows,
    total: processed.length,
    search,
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    filterValues,
    setFilter: (name: string, value: string) => {
      setFilterValues((f) => ({ ...f, [name]: value }));
      setPage(1);
    },
    sort,
    setSort,
    page: safePage,
    setPage,
    pageSize,
    setPageSize: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
  };
}
