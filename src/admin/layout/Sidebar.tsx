import { NavLink } from "react-router-dom";
import { ExternalLink, LogOut } from "lucide-react";
import { useAuth } from "../../cms/auth/AuthContext";
import { NAV_GROUPS, NAV_ITEMS, type NavItem } from "../navigation";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../ui/cn";

const linkBase =
  "group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900";

function Item({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  const link = (
    <NavLink
      to={item.path}
      end={item.id === "dashboard"}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) => cn(linkBase, collapsed && "justify-center px-0", isActive && "bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent")}
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
  return collapsed ? (
    <Tooltip content={item.label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/** Navigation shared by the docked sidebar and the mobile drawer. */
export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { logout } = useAuth();
  const base = import.meta.env.BASE_URL;
  return (
    <nav aria-label="Admin" className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-12 shrink-0 items-center border-b border-zinc-200 px-3", collapsed && "justify-center px-0")}>
        <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-xs font-bold text-white">
            P
          </span>
          {!collapsed && <span>Portfolio CMS</span>}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {NAV_GROUPS.map((g) => {
          const items = NAV_ITEMS.filter((i) => i.group === g.id);
          return (
            <section key={g.id} aria-labelledby={`nav-${g.id}`} className="mb-4 last:mb-0">
              <h2 id={`nav-${g.id}`} className={cn("mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-600", collapsed && "sr-only")}>
                {g.label}
              </h2>
              <ul className="m-0 list-none space-y-0.5 p-0">
                {items.map((item) => (
                  <li key={item.id}>
                    <Item item={item} collapsed={collapsed} onNavigate={onNavigate} />
                  </li>
                ))}
                {g.id === "system" && (
                  <li>
                    {collapsed ? (
                      <Tooltip content="Sign out" side="right">
                        <button type="button" aria-label="Sign out" onClick={() => void logout()} className={cn(linkBase, "w-full justify-center px-0")}>
                          <LogOut aria-hidden className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    ) : (
                      <button type="button" onClick={() => void logout()} className={cn(linkBase, "w-full")}>
                        <LogOut aria-hidden className="h-4 w-4 shrink-0" />
                        Sign out
                      </button>
                    )}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="shrink-0 border-t border-zinc-200 p-2">
        {collapsed ? (
          <Tooltip content="View portfolio" side="right">
            <a href={base} target="_blank" rel="noopener noreferrer" aria-label="View portfolio (opens in a new tab)" className={cn(linkBase, "justify-center px-0")}>
              <ExternalLink aria-hidden className="h-4 w-4" />
            </a>
          </Tooltip>
        ) : (
          <a href={base} target="_blank" rel="noopener noreferrer" className={linkBase}>
            <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
            View portfolio
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </nav>
  );
}
