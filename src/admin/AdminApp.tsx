import { useEffect, useMemo } from "react";
import { RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "../cms/auth/AuthProvider";
import { useAuth } from "../cms/auth/AuthContext";
import { createAdminRouter } from "./router";
import { AdminErrorBoundary } from "./pages/RouteError";
import { Toaster } from "./ui/Misc";
import { TooltipProvider } from "./ui/Tooltip";

/** Admin pages must never be indexed. */
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

/** Drop every cached query when the administrator signs out (no data survives logout). */
function ClearCacheOnSignOut({ client }: { client: QueryClient }) {
  const { state } = useAuth();
  useEffect(() => {
    if (state.status === "signedOut") client.clear();
  }, [state.status, client]);
  return null;
}

export function AdminApp() {
  useNoIndex();
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, error) => count < 1 && !/JWT|permission|42501/i.test(String((error as Error)?.message ?? error)),
          },
        },
      }),
    [],
  );
  const router = useMemo(() => createAdminRouter(), []);

  return (
    <AdminErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ClearCacheOnSignOut client={queryClient} />
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </AdminErrorBoundary>
  );
}
