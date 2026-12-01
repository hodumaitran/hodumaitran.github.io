import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../cms/PageHeader";
import { Card, CardBody, CardHeader } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { notify } from "../ui/toast";
import { ErrorState, LoadingSkeleton } from "../cms/States";
import { FileUploader } from "../cms/Uploaders";
import { check, db } from "../../cms/content/db";
import type { MediaAsset } from "../../cms/media/upload";

const LANGUAGES = [
  { code: "vi", label: "Vietnamese" },
  { code: "en", label: "English" },
];

interface ResumeRow {
  id: string;
  language: string;
  version: number;
  is_active: boolean;
  uploaded_at: string;
  media: MediaAsset | null;
}

function useResumes() {
  return useQuery({
    queryKey: ["content", "resumes"],
    queryFn: async (): Promise<ResumeRow[]> => {
      const rows = check(await db().from("resumes").select("id,language,version,is_active,uploaded_at,media_assets(*)").order("version", { ascending: false }));
      return rows.map((r) => ({ ...r, media: (r.media_assets as unknown as MediaAsset | null) ?? null }));
    },
  });
}

function Slot({ code, label, rows }: { code: string; label: string; rows: ResumeRow[] }) {
  const qc = useQueryClient();
  const mine = rows.filter((r) => r.language === code);
  const active = mine.find((r) => r.is_active) ?? null;
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["content", "resumes"] }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);

  /** New upload: it becomes the single active resume of this language. */
  const replace = useMutation({
    mutationFn: async (asset: MediaAsset | null) => {
      const client = db();
      if (active) check(await client.from("resumes").update({ is_active: false }).eq("id", active.id));
      if (!asset) return;
      const version = mine.reduce((m, r) => Math.max(m, r.version), 0) + 1;
      check(await client.from("resumes").insert({ language: code, version, title: asset.original_name ?? `CV (${label})`, media_id: asset.id, is_active: true }));
    },
    onSuccess: async (_d, asset) => {
      await refresh();
      notify.success(asset ? `${label} resume uploaded` : `${label} resume removed`);
    },
    onError: (e) => notify.error((e as Error).message),
  });

  return (
    <Card>
      <CardHeader
        title={`${label} resume`}
        description="PDF, up to 5 MB. Uploading a new file replaces the current one."
        actions={active ? <Badge tone="ok">Active · v{active.version}</Badge> : <Badge>None</Badge>}
      />
      <CardBody>
        <FileUploader label={`${label} resume`} kinds={["pdf"]} value={active?.media ?? null} onChange={(a) => replace.mutate(a)} disabled={replace.isPending} />
        {mine.length > 1 && <p className="mt-2 text-xs text-zinc-600">{mine.length - 1} earlier version(s) are kept but not shown on the website.</p>}
      </CardBody>
    </Card>
  );
}

export function ResumePage() {
  const q = useResumes();
  return (
    <>
      <PageHeader title="Resume" description="The CV visitors can download. Upload one PDF per language, then publish." />
      {q.isLoading && <LoadingSkeleton variant="form" rows={3} label="Loading resumes" />}
      {q.isError && <ErrorState title="Could not load resumes" message={(q.error as Error).message} onRetry={() => void q.refetch()} />}
      {q.data && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {LANGUAGES.map((l) => (
            <Slot key={l.code} code={l.code} label={l.label} rows={q.data} />
          ))}
        </div>
      )}
    </>
  );
}
