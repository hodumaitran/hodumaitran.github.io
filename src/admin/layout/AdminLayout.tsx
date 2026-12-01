import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Dialog as D } from "radix-ui";
import { ChevronsUpDown, CircleUser, ExternalLink, LogOut, Menu, PanelLeft, UserRound } from "lucide-react";
import { useAuth } from "../../cms/auth/AuthContext";
import { Breadcrumb } from "../cms/Breadcrumb";
import { breadcrumbsFor, fallbackLabel, findNavItem } from "../navigation";
import { Button } from "../ui/Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/DropdownMenu";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../ui/cn";
import { useIsDesktop, useSidebarCollapsed } from "./hooks";
import { SidebarNav } from "./Sidebar";
import { PublishButton } from "./PublishButton";

function AccountMenu() {
  const { state, logout } = useAuth();
  const navigate = useNavigate();
  const email = state.status === "admin" ? (state.user.email ?? "Administrator") : "";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="max-w-56 gap-2 px-2">
          <CircleUser aria-hidden className="h-5 w-5 shrink-0 text-zinc-600" />
          <span className="max-w-32 truncate max-md:hidden">{email}</span>
          <ChevronsUpDown aria-hidden className="h-3.5 w-3.5 text-zinc-500 max-md:hidden" />
          <span className="sr-only">Account menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          Signed in as
          <span className="block truncate text-[13px] font-medium text-zinc-900">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<UserRound className="h-4 w-4" />} onSelect={() => navigate("/admin/account")}>
          Account
        </DropdownMenuItem>
        <DropdownMenuItem icon={<LogOut className="h-4 w-4" />} onSelect={() => void logout()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Persistent admin shell: docked sidebar (desktop) or drawer (< 1024px), sticky header, page container. */
export function AdminLayout() {
  const location = useLocation();
  const isDesktop = useIsDesktop();
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const item = findNavItem(location.pathname);

  // Close the drawer when the viewport grows, and after every navigation.
  useEffect(() => setDrawerOpen(false), [location.pathname, isDesktop]);

  // Page title + move focus to the content on route change (screen-reader friendly).
  useEffect(() => {
    document.title = `${item?.label ?? fallbackLabel(location.pathname)} · Portfolio CMS`;
    main.current?.focus({ preventScroll: true });
  }, [item, location.pathname]);

  const toggle = () => (isDesktop ? setCollapsed(!collapsed) : setDrawerOpen((o) => !o));
  const toggleLabel = isDesktop ? (collapsed ? "Expand sidebar" : "Collapse sidebar") : "Open navigation";

  return (
    <div className="flex min-h-screen bg-zinc-50">
      <a href="#admin-main" className="skip-link" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>
        Skip to content
      </a>

      {isDesktop && (
        <aside
          aria-label="Sidebar"
          className={cn("sticky top-0 h-screen shrink-0 border-r border-zinc-200 bg-white transition-[width] duration-150", collapsed ? "w-14" : "w-60")}
        >
          <SidebarNav collapsed={collapsed} />
        </aside>
      )}

      {!isDesktop && (
        <D.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <D.Portal>
            <D.Overlay className="anim-fade fixed inset-0 z-40 bg-zinc-900/40" />
            <D.Content className="anim-drawer fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-zinc-200 bg-white shadow-xl">
              <D.Title className="sr-only">Navigation</D.Title>
              <D.Description className="sr-only">Admin navigation menu</D.Description>
              <SidebarNav onNavigate={() => setDrawerOpen(false)} />
            </D.Content>
          </D.Portal>
        </D.Root>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 sm:px-4">
          <Tooltip content={toggleLabel}>
            <Button variant="ghost" size="icon" aria-label={toggleLabel} aria-expanded={isDesktop ? !collapsed : drawerOpen} onClick={toggle}>
              {isDesktop ? <PanelLeft aria-hidden className="h-4 w-4" /> : <Menu aria-hidden className="h-4 w-4" />}
            </Button>
          </Tooltip>
          <Breadcrumb items={breadcrumbsFor(location.pathname)} />
          <div className="ml-auto flex items-center gap-1">
            <Button size="sm" asChild>
              <a href={import.meta.env.BASE_URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                <span className="max-sm:sr-only">View portfolio</span>
                <span className="sr-only sm:hidden">(opens in a new tab)</span>
              </a>
            </Button>
            <PublishButton />
            <AccountMenu />
          </div>
        </header>

        <main id="admin-main" ref={main} tabIndex={-1} className="min-w-0 flex-1 px-4 py-5 outline-none sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
