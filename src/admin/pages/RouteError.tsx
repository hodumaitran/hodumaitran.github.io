import { Component, type ErrorInfo, type ReactNode } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ErrorState } from "../cms/States";

function describe(error: unknown): string {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`;
  if (error instanceof Error) return error.message;
  return "Unexpected error.";
}

/** Router-level `errorElement`: a failed page render/lazy-load keeps the admin shell alive. */
export function RouteError() {
  const error = useRouteError();
  return (
    <Card className="mx-auto mt-6 max-w-xl">
      <ErrorState
        title="This page failed to load"
        message={describe(error)}
        onRetry={() => window.location.reload()}
      />
      <div className="pb-6 text-center">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </Card>
  );
}

/** Last-resort boundary around providers / layout. */
export class AdminErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Admin crashed:", error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="mx-auto mt-16 max-w-md px-4">
        <ErrorState title="The admin app hit an unexpected error" message={this.state.error.message} onRetry={() => window.location.reload()} />
      </main>
    );
  }
}

/** Shown while lazy route chunks load on first render. */
export function RouteFallback() {
  return (
    <p role="status" className="p-8 text-[13px] text-zinc-600">
      Loading…
    </p>
  );
}
