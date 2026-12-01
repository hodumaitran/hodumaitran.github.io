import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { Button } from "../ui/Button";
import { Dialog, DialogContent } from "../ui/Dialog";
import { useReturnFocus } from "../ui/useReturnFocus";
import { useMediaContext, useSignedUrls } from "../../cms/media/hooks";
import { listMedia, type MediaAsset } from "../../cms/media/upload";
import { formatBytes } from "../../cms/media/validate";
import { EmptyState, ErrorState, LoadingSkeleton } from "./States";
import { FilterDropdown, Pagination, SearchInput } from "./TableControls";
import { useDebouncedValue } from "./useDebouncedValue";

const PAGE_SIZE = 12;

/**
 * Choose an already-uploaded file. Server-side search/filter/pagination; one
 * query for the page and one batched request for all thumbnails.
 */
export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  kind = "all",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (asset: MediaAsset) => void;
  kind?: "image" | "pdf" | "all";
}) {
  const ctx = useMediaContext();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"image" | "pdf" | "all">(kind);
  const [page, setPage] = useState(1);
  const term = useDebouncedValue(search);

  const returnFocus = useReturnFocus(open);

  const q = useQuery({
    queryKey: ["media-picker", term, type, page],
    enabled: open,
    queryFn: () => listMedia(ctx.client, { search: term, kind: type, page, pageSize: PAGE_SIZE }),
  });
  const images = (q.data?.rows ?? []).filter((r) => r.mime_type.startsWith("image/"));
  const urls = useSignedUrls(images.map((r) => r.storage_path));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Choose a file"
        description="Select an existing file from the media library."
        className="max-w-3xl"
        onCloseAutoFocus={returnFocus}
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onValueChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            label="Search media"
            placeholder="Search by name or alt text"
          />
          {kind === "all" && (
            <FilterDropdown
              label="Type"
              value={type === "all" ? "" : type}
              onValueChange={(v) => {
                setType((v || "all") as "image" | "pdf" | "all");
                setPage(1);
              }}
              options={[
                { value: "image", label: "Images" },
                { value: "pdf", label: "PDF" },
              ]}
            />
          )}
        </div>

        {q.isLoading && <LoadingSkeleton variant="lines" rows={4} label="Loading media" />}
        {q.error && <ErrorState message={(q.error as Error).message} onRetry={() => void q.refetch()} />}
        {q.data && q.data.rows.length === 0 && (
          <EmptyState title="No files found" description={term ? "Try a different search." : "Upload a file first, then it will appear here."} />
        )}
        {q.data && q.data.rows.length > 0 && (
          <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 md:grid-cols-4">
            {q.data.rows.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(a);
                    onOpenChange(false);
                  }}
                  className="group w-full rounded-md border border-zinc-200 bg-white p-1.5 text-left hover:border-accent"
                >
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-sm bg-zinc-100">
                    {a.mime_type.startsWith("image/") && urls.data?.[a.storage_path] ? (
                      <img src={urls.data[a.storage_path]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <FileText aria-hidden className="h-6 w-6 text-zinc-500" />
                    )}
                  </div>
                  <span className="mt-1 block truncate text-xs font-medium text-zinc-900">{a.original_name ?? a.storage_path}</span>
                  <span className="block text-xs text-zinc-600">{formatBytes(a.size_bytes)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {q.data && q.data.total > PAGE_SIZE && (
          <div className="mt-3">
            <Pagination page={page} pageSize={PAGE_SIZE} total={q.data.total} onPageChange={setPage} />
          </div>
        )}
        <div className="mt-3 flex justify-end">
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
