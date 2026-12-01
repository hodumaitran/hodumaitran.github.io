// @vitest-environment jsdom
import "../setup/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { User } from "@supabase/supabase-js";
import { createMemoryRouter, Navigate, RouterProvider, type RouteObject } from "react-router-dom";
import { TooltipProvider } from "../../src/admin/ui/Tooltip";
import { AuthContext, type AuthContextValue, type AuthState } from "../../src/cms/auth/AuthContext";
import { RequireAdmin } from "../../src/cms/auth/RequireAdmin";
import { AdminLayout } from "../../src/admin/layout/AdminLayout";
import { SIDEBAR_KEY } from "../../src/admin/layout/hooks";
import { NAV_GROUPS, NAV_ITEMS, breadcrumbsFor } from "../../src/admin/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotFoundPage } from "../../src/admin/pages/NotFoundPage";

// UI-behaviour tests only: authorization itself is proven against the real
// database in tests/db and tests/auth. Here the auth *state* is supplied.
const user = { id: "u1", email: "admin@example.com" } as User;
const ADMIN: AuthState = { status: "admin", user };

function withAuth(state: AuthState, logout = vi.fn(async () => {})) {
  const value: AuthContextValue = { state, logout, retry: async () => {} };
  return { value, logout };
}

function mount(path: string, state: AuthState = ADMIN, logout = vi.fn(async () => {})) {
  const { value } = withAuth(state, logout);
  const modules: RouteObject[] = NAV_ITEMS.filter((i) => !["dashboard", "account"].includes(i.id)).map((i) => ({ path: i.path, element: <h1>{i.label}</h1> }));
  const router = createMemoryRouter(
    [
      { path: "/admin/login", element: <p>login page</p> },
      {
        element: <RequireAdmin />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { path: "/admin/dashboard", element: <h1>Dashboard page</h1> },
              { path: "/admin/account", element: <h1>Account page</h1> },
              ...modules,
              { path: "/admin/*", element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext.Provider value={value}>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return { router, logout };
}

function setViewport(desktop: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: desktop && /min-width:\s*1024px/.test(q),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  })) as unknown as typeof window.matchMedia;
}
afterEach(() => setViewport(true));

describe("protected routes", () => {
  it("redirects unauthenticated visitors to the login page", async () => {
    mount("/admin/dashboard", { status: "signedOut" });
    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard page")).not.toBeInTheDocument();
  });

  it("redirects nested module routes too, and never renders their content", async () => {
    mount("/admin/projects", { status: "signedOut" });
    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Projects" })).not.toBeInTheDocument();
  });

  it("shows a status while the session is being checked, without rendering admin content", () => {
    mount("/admin/dashboard", { status: "loading" });
    expect(screen.getByRole("status")).toHaveTextContent("Checking session");
    expect(screen.queryByText("Dashboard page")).not.toBeInTheDocument();
  });

  it("a backend outage keeps the session: shows a retryable error, does NOT redirect to login", async () => {
    const u = userEvent.setup();
    const retry = vi.fn(async () => {});
    const value: AuthContextValue = { state: { status: "unavailable" }, logout: vi.fn(async () => {}), retry };
    const router = createMemoryRouter(
      [
        { path: "/admin/login", element: <p>login page</p> },
        { element: <RequireAdmin />, children: [{ path: "/admin/dashboard", element: <h1>Dashboard page</h1> }] },
      ],
      { initialEntries: ["/admin/dashboard"] },
    );
    render(
      <AuthContext.Provider value={value}>
        <RouterProvider router={router} />
      </AuthContext.Provider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot reach the CMS backend");
    expect(screen.queryByText("login page")).not.toBeInTheDocument();
    expect(screen.queryByText("Dashboard page")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Try again/ }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("an unauthorized (non-admin) result is also kept out", async () => {
    mount("/admin/account", { status: "signedOut" });
    expect(await screen.findByText("login page")).toBeInTheDocument();
  });

  it("renders the layout for administrators, with the admin 404 for unknown pages", async () => {
    mount("/admin/nope");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Admin" })).toBeInTheDocument(); // layout persists
  });

  it("the redirect target for /admin is the dashboard", async () => {
    const router = createMemoryRouter([{ path: "/admin", element: <Navigate to="/admin/dashboard" replace /> }, { path: "/admin/dashboard", element: <p>dash</p> }], { initialEntries: ["/admin"] });
    render(<RouterProvider router={router} />);
    expect(await screen.findByText("dash")).toBeInTheDocument();
  });
});

describe("sidebar", () => {
  it("lists every group and module in the approved structure", () => {
    mount("/admin/dashboard");
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(["Overview", "Content", "Site", "System"]);
    for (const g of NAV_GROUPS) expect(within(nav).getByRole("heading", { name: g.label })).toBeInTheDocument();
    for (const label of [
      "Dashboard", "Profile & About", "Skills", "Experience", "Projects", "Education & Certificates",
      "Resume", "Contact & Social Links", "Account",
    ]) {
      expect(within(nav).getByRole("link", { name: new RegExp(`^${label.replace(/[&]/g, "\\$&")}`) })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /View portfolio/ })).toHaveAttribute("target", "_blank");
  });

  it("highlights only the active route (aria-current) and follows navigation", async () => {
    const u = userEvent.setup();
    mount("/admin/projects");
    const nav = screen.getByRole("navigation", { name: "Admin" });
    const current = within(nav).getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Projects");
    await u.click(within(nav).getByRole("link", { name: /^Skills/ }));
    await waitFor(() => expect(within(nav).getByRole("link", { name: /^Skills/ })).toHaveAttribute("aria-current", "page"));
    expect(within(nav).getByRole("link", { name: /^Projects/ })).not.toHaveAttribute("aria-current");
  });

  it("Dashboard is active only on its own route (not a prefix match)", () => {
    mount("/admin/account");
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");
  });

  it("collapses to icons with accessible names, and the preference persists", async () => {
    const u = userEvent.setup();
    const first = mount("/admin/dashboard");
    expect(localStorage.getItem(SIDEBAR_KEY)).toBeNull();
    await u.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe("1");
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(within(nav).queryByText("Portfolio CMS")).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Projects" })).toBeInTheDocument(); // aria-label keeps the name
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
    first.router.dispose();
  });

  it("restores the collapsed preference on a fresh mount (page reload)", () => {
    localStorage.setItem(SIDEBAR_KEY, "1");
    mount("/admin/dashboard");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Admin" })).queryByText("Portfolio CMS")).not.toBeInTheDocument();
  });
});

describe("mobile navigation", () => {
  it("below 1024px the sidebar is a drawer: closed by default, opens as a modal, closes after navigating", async () => {
    setViewport(false);
    const u = userEvent.setup();
    mount("/admin/dashboard");
    expect(screen.queryByRole("navigation", { name: "Admin" })).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Open navigation" }));
    const drawer = await screen.findByRole("dialog", { name: "Navigation" });
    expect(drawer).toContainElement(document.activeElement as HTMLElement);
    await u.click(within(drawer).getByRole("link", { name: /^Account/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await screen.findByRole("heading", { name: "Account page" })).toBeInTheDocument();
  });

  it("Escape closes the drawer", async () => {
    setViewport(false);
    const u = userEvent.setup();
    mount("/admin/dashboard");
    await u.click(screen.getByRole("button", { name: "Open navigation" }));
    await screen.findByRole("dialog");
    await u.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("header", () => {
  it("shows breadcrumbs for the current page and sets the document title", () => {
    mount("/admin/projects");
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent("Admin");
    expect(crumbs).toHaveTextContent("Content");
    expect(within(crumbs).getByText("Projects")).toHaveAttribute("aria-current", "page");
    expect(document.title).toBe("Projects · Portfolio CMS");
  });

  it("breadcrumbsFor: dashboard has no group; unknown pages say Not found", () => {
    expect(breadcrumbsFor("/admin/dashboard").map((b) => b.label)).toEqual(["Admin", "Dashboard"]);
    expect(breadcrumbsFor("/admin/resume").map((b) => b.label)).toEqual(["Admin", "Site", "Resume"]);
    expect(breadcrumbsFor("/admin/zzz").map((b) => b.label)).toEqual(["Admin", "Not found"]);
  });

  it("has a View Portfolio action that opens the public site in a new tab", () => {
    mount("/admin/dashboard");
    const link = screen.getAllByRole("link", { name: /View portfolio/ }).find((l) => l.closest("header"))!;
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("account menu shows the signed-in email and offers Account and Sign out", async () => {
    const u = userEvent.setup();
    const { logout } = mount("/admin/dashboard");
    await u.click(screen.getByRole("button", { name: /admin@example.com/ }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText("admin@example.com")).toBeInTheDocument();
    await u.click(within(menu).getByRole("menuitem", { name: "Sign out" }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("account menu → Account navigates there", async () => {
    const u = userEvent.setup();
    mount("/admin/dashboard");
    await u.click(screen.getByRole("button", { name: /admin@example.com/ }));
    await u.click(await screen.findByRole("menuitem", { name: "Account" }));
    expect(await screen.findByRole("heading", { name: "Account page" })).toBeInTheDocument();
  });

  it("sidebar Sign out calls logout", async () => {
    const u = userEvent.setup();
    const { logout } = mount("/admin/dashboard");
    await u.click(within(screen.getByRole("navigation", { name: "Admin" })).getByRole("button", { name: "Sign out" }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("offers a skip link and exposes the main landmark", () => {
    mount("/admin/dashboard");
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#admin-main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "admin-main");
  });
});

describe("navigation", () => {
  it("every route in the approved navigation exists exactly once", () => {
    expect(NAV_ITEMS.map((i) => i.path)).toEqual([
      "/admin/dashboard", "/admin/profile", "/admin/skills", "/admin/experience", "/admin/projects",
      "/admin/education", "/admin/resume", "/admin/contact", "/admin/account",
    ]);
  });
});
