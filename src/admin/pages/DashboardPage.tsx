import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, FilePlus2, FileUser, Plus, RefreshCw, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { supabase } from "../../cms/lib/supabase";
import {
  ACTION_LABEL,
  contentTypeLabel,
  fetchDashboard,
  MODULE_KEYS,
  type ActivityRow,
  type DashboardData,
  type ModuleKey,
} from "../../cms/dashboard/dashboard";
import { Button } from "../ui/Button";
import { Card, CardBody, CardHeader } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { PageHeader } from "../cms/PageHeader";
import { StatusBadge } from "../cms/StatusBadge";
import { EmptyState, ErrorState, LoadingSkeleton } from "../cms/States";
import { DataTable, type Column } from "../cms/DataTable";
import { NAV_ITEMS } from "../navigation";

const MODULE_LABEL: Record<ModuleKey, { label: string; navId: string; singleton?: boolean }> = {
  profile: { label: "Profile", navId: "profile", singleton: true },
  about: { label: "About", navId: "profile", singleton: true },
  skills: { label: "Skills", navId: "skills" },
  experience: { label: "Experience", navId: "experience" },
  projects: { label: "Projects", navId: "projects" },
  resume: { label: "Resume", navId: "resume" },
  contact: { label: "Contact & social links", navId: "contact" },
};

const nav = (id: string) => NAV_ITEMS.find((n) => n.id === id)!;

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

function relative(iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, secs] of steps) if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  return "just now";
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-xs text-zinc-600">{label}</dt>
      <dd className="m-0 mt-0.5 text-xl font-semibold tabular-nums text-zinc-900">
        {value}
        {hint && <span className="block text-xs font-normal text-zinc-600">{hint}</span>}
      </dd>
    </div>
  );
}

function Stats({ data }: { data: DashboardData }) {
  const c = data.counts;
  return (
    <dl aria-label="Content totals" className="m-0 grid grid-cols-2 divide-x divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white md:grid-cols-3 xl:grid-cols-6 xl:divide-y-0">
      <Stat label="Projects" value={c.projects.total} />
      <Stat label="Published projects" value={c.projects.published} />
      <Stat label="Draft projects" value={c.projects.draft} hint={c.projects.archived ? `${c.projects.archived} archived` : undefined} />
      <Stat label="Skills" value={c.skills} />
      <Stat label="Work experiences" value={c.experiences} />
      <Stat label="Certificates & awards" value={c.certificates + c.awards} hint={`${c.certificates} certificates · ${c.awards} awards`} />
    </dl>
  );
}

interface QuickAction {
  id: string;
  label: string;
  icon: LucideIcon;
  navId: string;
  hint: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: "add-project", label: "Add project", icon: Plus, navId: "projects", hint: "Create a new project draft" },
  { id: "profile", label: "Update profile", icon: UserRound, navId: "profile", hint: "Edit name, titles and hero" },
  { id: "add-skill", label: "Add skill", icon: Wrench, navId: "skills", hint: "Add a skill to a category" },
  { id: "resume", label: "Upload resume", icon: FileUser, navId: "resume", hint: "Upload or replace the CV" },
];

function QuickActions() {
  return (
    <Card>
      <CardHeader title="Quick actions" />
      <ul className="m-0 list-none divide-y divide-zinc-200 p-0">
        {QUICK_ACTIONS.map((a) => {
          const item = nav(a.navId);
          const Icon = a.icon;
          const body = (
            <>
              <Icon aria-hidden className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">{a.label}</span>
            </>
          );
          return (
            <li key={a.id}>
              <Link to={item.path} className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-zinc-900 hover:bg-zinc-50">
                {body}
              </Link>
            </li>
          );
        })}
        <li>
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-zinc-900 hover:bg-zinc-50">
            <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
            <span className="flex-1">View portfolio</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      </ul>
    </Card>
  );
}

function ContentOverview({ data }: { data: DashboardData }) {
  return (
    <Card>
      <CardHeader title="Content overview" description="Publishing status of each public section." />
      <ul className="m-0 list-none divide-y divide-zinc-200 p-0">
        {MODULE_KEYS.map((k) => {
          const m = data.modules[k];
          const meta = MODULE_LABEL[k];
          const item = nav(meta.navId);
          return (
            <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px]">
              <span className="w-40 shrink-0 font-medium text-zinc-900">
                <Link className="hover:underline" to={item.path}>{meta.label}</Link>
              </span>
              <StatusBadge status={m.status} />
              <span className="text-xs text-zinc-600">
                {meta.singleton ? (m.has_content ? "Has content" : "Empty") : `${m.items} ${m.items === 1 ? "item" : "items"}`}
              </span>
              <span className="ml-auto text-xs text-zinc-600">
                {m.published_at ? `Published v${m.published_version} · ${fmtDate(m.published_at)}` : "Never published"}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const activityColumns: Column<ActivityRow>[] = [
  {
    id: "when",
    header: "When",
    cell: (r) => (
      <time dateTime={r.created_at} title={fmtDate(r.created_at)} className="whitespace-nowrap">
        {relative(r.created_at)}
      </time>
    ),
  },
  { id: "action", header: "Action", cell: (r) => <Badge tone={r.action === "delete" ? "danger" : r.action === "insert" ? "ok" : "neutral"}>{ACTION_LABEL[r.action]}</Badge> },
  { id: "type", header: "Content", cell: (r) => contentTypeLabel(r.table_name) },
  { id: "record", header: "Record", hideBelow: "md", cell: (r) => (r.record_name ? <span className="block max-w-64 truncate" title={r.record_name}>{r.record_name}</span> : <span className="text-zinc-500">—</span>) },
  { id: "admin", header: "Administrator", hideBelow: "sm", cell: (r) => r.actor_email ?? <span className="text-zinc-600">System</span> },
];

function RecentActivity({ data }: { data: DashboardData }) {
  return (
    <section aria-labelledby="activity-h" className="mt-5">
      <h2 id="activity-h" className="mb-2 text-sm font-semibold text-zinc-900">
        Recent activity
      </h2>
      <DataTable
        caption="Recent content activity"
        columns={activityColumns}
        data={data.activity}
        getRowId={(r) => r.id}
        emptyState={<EmptyState headingLevel={3} title="No activity yet" description="Changes you make to content will be listed here." />}
      />
    </section>
  );
}

export function DashboardPage() {
  const q = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => {
      if (!supabase) throw new Error("The CMS backend is not configured.");
      return fetchDashboard(supabase);
    },
  });

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={
          q.data?.activity[0]
            ? `Content status across your portfolio. Last change ${relative(q.data.activity[0].created_at)}.`
            : "Content status across your portfolio."
        }
        actions={
          <Button size="sm" onClick={() => void q.refetch()} loading={q.isFetching && !q.isLoading} aria-label="Refresh dashboard">
            <RefreshCw aria-hidden className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      {q.isLoading && <LoadingSkeleton variant="stats" rows={6} label="Loading dashboard" />}

      {q.isError && (
        <Card>
          <CardBody>
            <ErrorState title="Could not load the dashboard" message={(q.error as Error).message} onRetry={() => void q.refetch()} />
          </CardBody>
        </Card>
      )}

      {q.data && (
        <>
          <Stats data={q.data} />
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_20rem]">
            <ContentOverview data={q.data} />
            <QuickActions />
          </div>
          <RecentActivity data={q.data} />
          {q.data.counts.projects.total === 0 && q.data.counts.skills === 0 && (
            <p className="mt-4 flex items-center gap-2 text-xs text-zinc-600">
              <FilePlus2 aria-hidden className="h-3.5 w-3.5" /> Your content database is empty. Add content from the menu, then press Publish.
            </p>
          )}
        </>
      )}
    </>
  );
}
