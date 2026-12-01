import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudUpload } from "lucide-react";
import { Button } from "../ui/Button";
import { Tooltip } from "../ui/Tooltip";
import { notify } from "../ui/toast";
import { fetchDashboard } from "../../cms/dashboard/dashboard";
import { supabase } from "../../cms/lib/supabase";
import { publishAll } from "../../cms/content/publish";

/** One button for the whole workflow: edit → save → Publish (copies new files, snapshots all sections). */
export function PublishButton() {
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetchDashboard(supabase!),
    enabled: Boolean(supabase),
  });
  const pending = status.data ? Object.values(status.data.modules).some((m) => m.status === "changes" || m.status === "unpublished") : false;

  const publish = useMutation({
    mutationFn: publishAll,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["dashboard"] });
      notify.success("Published. Your changes are now live on the website.");
    },
    onError: (e) => notify.error(`Publishing failed: ${(e as Error).message}`),
  });

  return (
    <Tooltip content={pending ? "You have saved changes that are not on the website yet" : "Everything saved is already on the website"}>
      <Button variant="primary" size="sm" loading={publish.isPending} onClick={() => publish.mutate()}>
        <CloudUpload aria-hidden className="h-3.5 w-3.5" />
        <span>Publish</span>
        {pending && (
          <>
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
            <span className="sr-only">(unpublished changes)</span>
          </>
        )}
      </Button>
    </Tooltip>
  );
}
