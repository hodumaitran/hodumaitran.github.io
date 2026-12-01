import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { PageHeader } from "../cms/PageHeader";
import { EmptyState } from "../cms/States";

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Card>
        <EmptyState
          icon={<SearchX className="h-6 w-6" />}
          title="This admin page does not exist"
          description="The address may be mistyped or the page may have moved."
          action={
            <Button asChild variant="primary">
              <Link to="/admin/dashboard">Go to dashboard</Link>
            </Button>
          }
        />
      </Card>
    </>
  );
}
