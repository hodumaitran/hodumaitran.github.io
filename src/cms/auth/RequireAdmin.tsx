import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { ErrorState } from "../../admin/cms/States";

/**
 * Route guard. This is a UX convenience only: every request is authorised by
 * Row Level Security in Postgres regardless of what the client renders.
 */
export function RequireAdmin() {
  const { state, retry } = useAuth();
  const location = useLocation();

  if (state.status === "loading") {
    return <p className="p-8 text-sm text-neutral-500" role="status">Checking session…</p>;
  }
  if (state.status === "unavailable") {
    return (
      <main className="mx-auto mt-16 max-w-md px-4">
        <ErrorState
          title="Cannot reach the CMS backend"
          message="You are still signed in. Check that the backend is running, then try again."
          onRetry={() => void retry()}
        />
      </main>
    );
  }
  if (state.status !== "admin") {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
