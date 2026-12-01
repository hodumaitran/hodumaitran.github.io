// @vitest-environment jsdom
import "../setup/dom";
import { describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { DataTable, type Column } from "../../src/admin/cms/DataTable";
import { useClientTable } from "../../src/admin/cms/useClientTable";
import { SearchInput } from "../../src/admin/cms/TableControls";
import { EmptyState } from "../../src/admin/cms/States";

interface Row {
  id: string;
  name: string;
  kind: "web" | "ai";
  score: number | null;
}
const DATA: Row[] = [
  { id: "1", name: "Alpha", kind: "web", score: 10 },
  { id: "2", name: "Écho", kind: "ai", score: 30 },
  { id: "3", name: "Charlie", kind: "web", score: null },
  { id: "4", name: "bravo", kind: "ai", score: 20 },
  { id: "5", name: "Delta", kind: "web", score: 5 },
  { id: "6", name: "Foxtrot", kind: "ai", score: 1 },
  { id: "7", name: "Golf", kind: "web", score: 7 },
];
const columns: Column<Row>[] = [
  { id: "name", header: "Name", sortable: true, sortValue: (r) => r.name, cell: (r) => r.name },
  { id: "kind", header: "Kind", cell: (r) => r.kind },
  { id: "score", header: "Score", sortable: true, sortValue: (r) => r.score, align: "right", cell: (r) => r.score ?? "—" },
];

function Harness({ onBulk = vi.fn() }: { onBulk?: (ids: string[]) => void }) {
  const t = useClientTable(DATA, {
    columns,
    getSearchText: (r) => r.name,
    filters: { kind: (r, v) => r.kind === v },
    pageSize: 3,
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  return (
    <>
      <SearchInput value={t.search} onValueChange={t.setSearch} />
      <button onClick={() => t.setFilter("kind", "ai")}>only-ai</button>
      <button onClick={() => t.setFilter("kind", "")}>all-kinds</button>
      <DataTable
        caption="Demo"
        columns={columns}
        data={t.rows}
        getRowId={(r) => r.id}
        sort={t.sort}
        onSortChange={t.setSort}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        bulkActions={(ids) => <button onClick={() => onBulk(ids)}>bulk-go</button>}
        rowActions={(r) => <button aria-label={`edit ${r.name}`}>edit</button>}
        pagination={{ page: t.page, pageSize: t.pageSize, total: t.total, onPageChange: t.setPage }}
      />
    </>
  );
}
/** Text of the Name column. It is cell 1 when a checkbox column exists, else cell 0. */
const names = (nameCell = 1) => within(screen.getAllByRole("table")[0]).getAllByRole("row").slice(1).map((r) => within(r).queryAllByRole("cell")[nameCell]?.textContent);

describe("DataTable", () => {
  it("renders typed columns and an accessible caption/region", () => {
    render(<Harness />);
    expect(screen.getByRole("table", { name: "Demo" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Demo \(scrollable\)/ })).toHaveAttribute("tabindex", "0");
    expect(names()).toEqual(["Alpha", "Écho", "Charlie"]);
  });

  it("sorts ascending → descending → none, with aria-sort; nulls sort last", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const scoreTh = screen.getByRole("columnheader", { name: /Score/ });
    expect(scoreTh).toHaveAttribute("aria-sort", "none");
    await user.click(within(scoreTh).getByRole("button"));
    expect(scoreTh).toHaveAttribute("aria-sort", "ascending");
    expect(names()).toEqual(["Foxtrot", "Delta", "Golf"]); // 1, 5, 7
    await user.click(within(scoreTh).getByRole("button"));
    expect(scoreTh).toHaveAttribute("aria-sort", "descending");
    expect(names()).toEqual(["Écho", "bravo", "Alpha"]); // 30, 20, 10 (null score "Charlie" stays last)
    await user.click(within(scoreTh).getByRole("button"));
    expect(scoreTh).toHaveAttribute("aria-sort", "none");
    expect(names()[0]).toBe("Alpha");
  });

  it("sorts text case- and accent-insensitively", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(within(screen.getByRole("columnheader", { name: /Name/ })).getByRole("button"));
    expect(names()).toEqual(["Alpha", "bravo", "Charlie"]);
  });

  it("search ignores case and diacritics, and resets to page 1", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Next page/ }));
    expect(screen.getByText(/Page 2 of 3/)).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "echo");
    expect(names()).toEqual(["Écho"]);
    expect(screen.getByText("Showing 1–1 of 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(3);
  });

  it("filters rows and updates the total", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("only-ai"));
    expect(names()).toEqual(["Écho", "bravo", "Foxtrot"]);
    expect(screen.getByText("Showing 1–3 of 3")).toBeInTheDocument();
    await user.click(screen.getByText("all-kinds"));
    expect(screen.getByText("Showing 1–3 of 7")).toBeInTheDocument();
  });

  it("paginates and disables Previous/Next at the ends", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(names()).toEqual(["Golf"]);
    expect(screen.getByText("Showing 7–7 of 7")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("selects rows, shows the bulk bar, passes ids to the bulk action, and clears", async () => {
    const user = userEvent.setup();
    const onBulk = vi.fn();
    render(<Harness onBulk={onBulk} />);
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select row 1" }));
    await user.click(screen.getByRole("checkbox", { name: "Select row 3" }));
    const bar = screen.getByRole("region", { name: "Bulk actions" });
    expect(within(bar).getByText("2 selected")).toBeInTheDocument();
    await user.click(within(bar).getByText("bulk-go"));
    expect(onBulk).toHaveBeenCalledWith(["1", "3"]);
    await user.click(within(bar).getByText("Clear selection"));
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
  });

  it("select-all covers the visible page and shows an indeterminate state for partial selection", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const all = screen.getByRole("checkbox", { name: "Select all rows on this page" });
    await user.click(screen.getByRole("checkbox", { name: "Select row 1" }));
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await user.click(all);
    expect(all).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    await user.click(all);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  it("ArrowDown / ArrowUp move focus to the same control in the next / previous row", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole("checkbox", { name: "Select row 1" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("checkbox", { name: "Select row 2" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowUp}");
    expect(screen.getByRole("checkbox", { name: "Select row 2" })).toHaveFocus();
    screen.getByRole("button", { name: "edit Alpha" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "edit Écho" })).toHaveFocus();
  });

  it("renders row actions with accessible names", () => {
    render(<Harness />);
    expect(screen.getAllByRole("button", { name: /^edit / })).toHaveLength(3);
  });
});

describe("DataTable states", () => {
  const base = { caption: "States", columns, getRowId: (r: Row) => r.id };

  it("loading: skeleton rows, aria-busy, and a status announcement", () => {
    render(<DataTable {...base} data={undefined} />);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading States");
    expect(screen.queryByRole("cell", { name: "Alpha" })).not.toBeInTheDocument();
  });

  it("empty: shows the provided empty state (or a default)", () => {
    const { rerender } = render(<DataTable {...base} data={[]} emptyState={<EmptyState title="Nothing matches" />} />);
    expect(screen.getByRole("heading", { name: "Nothing matches" })).toBeInTheDocument();
    rerender(<DataTable {...base} data={[]} />);
    expect(screen.getByRole("heading", { name: "Nothing here yet" })).toBeInTheDocument();
  });

  it("error: shows the message, hides pagination, and retry calls back", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <DataTable {...base} data={undefined} error={new Error("boom")} onRetry={onRetry} pagination={{ page: 1, pageSize: 10, total: 0, onPageChange: () => {} }} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("boom");
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Try again/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("is presentation-only: server-side mode calls handlers instead of sorting itself", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <DataTable
        {...base}
        data={DATA.slice(0, 2)}
        sort={null}
        onSortChange={onSortChange}
        pagination={{ page: 1, pageSize: 2, total: 100, onPageChange }}
      />,
    );
    await user.click(within(screen.getByRole("columnheader", { name: /Name/ })).getByRole("button"));
    expect(onSortChange).toHaveBeenCalledWith({ id: "name", dir: "asc" });
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(names(0)).toEqual(["Alpha", "Écho"]); // untouched order: no client sorting
  });
});

describe("useClientTable", () => {
  it("handles undefined data and clamps the page when results shrink", () => {
    const { result } = renderHook(() => useClientTable<Row>(undefined, { columns }));
    expect(result.current.rows).toEqual([]);
    expect(result.current.total).toBe(0);

    const r2 = renderHook(() => useClientTable(DATA, { columns, getSearchText: (r) => r.name, pageSize: 3 }));
    act(() => r2.result.current.setPage(3));
    expect(r2.result.current.page).toBe(3);
    act(() => r2.result.current.setSearch("alpha"));
    expect(r2.result.current.page).toBe(1);
    expect(r2.result.current.rows.map((r) => r.name)).toEqual(["Alpha"]);
  });
});
