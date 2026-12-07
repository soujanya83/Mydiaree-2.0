import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Sparkles, X, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { navConfig } from "@/constants/nav";
import { parentNavConfig } from "@/constants/parentNav";
import { useUiStore } from "@/stores/uiStore";
import { usePermissions } from "@/hooks/usePermissions";
import {
  ROUTE_PERMISSIONS,
  FULL_ACCESS_ADMIN_ROUTES,
  SUPERADMIN_ONLY_ROUTES,
} from "@/constants/permissionMap";
import { useCentreStore } from "@/stores/centreStore";
import logoLong from "@/assets/mydiaree_long_logo.png";
import logoShort from "@/assets/mydiearee_short_logo.png";

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mobileOpen = useUiStore((s) => s.mobileSidebarOpen);
  const setMobileOpen = useUiStore((s) => s.setMobileSidebarOpen);
  const expandedGroups = useUiStore((s) => s.expandedGroups);
  const toggleGroup = useUiStore((s) => s.toggleGroup);
  const activeCenterDetails = useCentreStore((s) => s.activeCenterDetails);

  const pathname = useLocation().pathname;
  const isActive = (to) => pathname === to || pathname.startsWith(to + "/");

  const { canAny, isSuperadmin, isCenteradmin, hasFullAccess, isParent, isStaff } = usePermissions();

  // ----- Filter nav items by permission -----
  const filteredNav = useMemo(() => {
    if (isParent) {
      return parentNavConfig;
    }

    return navConfig
      .map((group) => {
        // Single-link group (e.g. Dashboard) — always visible
        if (group.to && !group.items) {
          if (group.to === "/forms" && isStaff) {
            return null;
          }
          return group;
        }

        // Group with sub-items — filter children
        const visibleItems = (group.items || []).filter((item) => {
          // Hide Forms navigation for Staff users
          if (item.to === "/forms" && isStaff) {
            return false;
          }

          // Superadmin + Centeradmin (e.g. IP Management)
          if (FULL_ACCESS_ADMIN_ROUTES.includes(item.to)) {
            return hasFullAccess;
          }

          // Superadmin-only routes
          if (SUPERADMIN_ONLY_ROUTES.includes(item.to)) {
            return isSuperadmin;
          }

          // Hide Center Settings for Centeradmin users
          // if (item.to === "/settings" && isCenteradmin) {
          //   return false;
          // } 

          // Check route permissions
          const perms = ROUTE_PERMISSIONS[item.to];
          if (!perms || perms.length === 0) {
            // No permissions defined → always visible
            return true;
          }
          return canAny(perms);
        });

        // If no visible children → hide the entire group
        if (visibleItems.length === 0) return null;

        return { ...group, items: visibleItems };
      })
      .filter(Boolean);
  }, [canAny, isSuperadmin, isCenteradmin, hasFullAccess, isParent, isStaff]);

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200",
          collapsed ? "w-16" : "w-64",
          "lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <button
          onClick={toggleSidebar}
          className="absolute right-0 top-8 z-10 hidden h-9 w-9 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-sidebar-border bg-card text-foreground shadow-sm transition-colors hover:bg-muted lg:inline-flex"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-5 w-5" />
          ) : (
            <PanelLeftClose className="h-5 w-5" />
          )}
        </button>

        {/* Brand */}
        <div
          className={cn(
            "relative flex h-16 items-center justify-center border-b border-sidebar-border",
            collapsed ? "px-0" : "px-4",
          )}
        >
          <Link to="/dashboard" className="flex items-center justify-center">
            {collapsed ? (
              activeCenterDetails?.center_logo_url ? (
                <img
                  src={activeCenterDetails.center_logo_url}
                  alt={activeCenterDetails.centerName || "Center"}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Building2 className="h-4 w-4" />
                </div>
              )
            ) : activeCenterDetails?.center_logo_url ? (
              <img
                src={activeCenterDetails.center_logo_url}
                alt={activeCenterDetails.centerName || "Center"}
                className="h-10 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <div className="flex h-10 items-center justify-center">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-4 lg:hidden rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <ul className="space-y-0.5">
            {filteredNav.map((group) => {
              const Icon = group.icon;

              // Single-link group (Dashboard or external link)
              if (group.to && !group.items) {
                const isExternal = group.external || group.to.startsWith("http");
                if (isExternal) {
                  return (
                    <li key={group.key}>
                      <a
                        href={group.to}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-sidebar-foreground/90 hover:bg-primary/15 hover:text-sidebar-foreground",
                          collapsed && "justify-center px-2",
                        )}
                        title={collapsed ? group.label : undefined}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span>{group.label}</span>}
                      </a>
                    </li>
                  );
                }
                const active = isActive(group.to);
                return (
                  <li key={group.key}>
                    <Link
                      to={group.to}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary text-primary-foreground shadow-glow"
                          : "text-sidebar-foreground/90 hover:bg-primary/15 hover:text-sidebar-foreground",
                        collapsed && "justify-center px-2",
                      )}
                      title={collapsed ? group.label : undefined}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{group.label}</span>}
                    </Link>
                  </li>
                );
              }

              const open = !!expandedGroups[group.key];
              const hasActiveChild = group.items?.some((it) => isActive(it.to));

              return (
                <li key={group.key}>
                  <button
                    onClick={() => toggleGroup(group.key)}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      hasActiveChild
                        ? "text-primary"
                        : "text-sidebar-foreground/90 hover:bg-primary/15 hover:text-sidebar-foreground",
                      collapsed && "justify-center px-2",
                    )}
                    title={collapsed ? group.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left">{group.label}</span>
                        <ChevronDown
                          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
                        />
                      </>
                    )}
                  </button>

                  {/* Submenu */}
                  {!collapsed && group.items && open && (
                    <ul className="mt-0.5 space-y-0.5 pl-7">
                      {group.items.map((item) => {
                        const SubIcon = item.icon;
                        const isExternal = item.external || (item.to && item.to.startsWith("http"));
                        if (isExternal) {
                          return (
                            <li key={item.label}>
                              <a
                                href={item.to}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setMobileOpen(false)}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors text-sidebar-foreground/75 hover:bg-primary/10 hover:text-sidebar-foreground",
                                )}
                              >
                                {SubIcon && <SubIcon className="h-3.5 w-3.5" />}
                                <span>{item.label}</span>
                              </a>
                            </li>
                          );
                        }
                        const active = isActive(item.to);
                        return (
                          <li key={item.to}>
                            <Link
                              to={item.to}
                              onClick={() => setMobileOpen(false)}
                              className={cn(
                                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors",
                                active
                                  ? "bg-primary/15 text-primary font-semibold"
                                  : "text-sidebar-foreground/75 hover:bg-primary/10 hover:text-sidebar-foreground",
                              )}
                            >
                              {SubIcon && <SubIcon className="h-3.5 w-3.5" />}
                              <span>{item.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        {/* {!collapsed && (
          <div className="border-t border-sidebar-border p-3">
            <div className="rounded-lg bg-sidebar-accent p-3">
              <p className="text-xs font-semibold text-sidebar-foreground">Need help?</p>
              <p className="mt-1 text-[11px] text-sidebar-muted">
                Visit our help centre or contact support.
              </p>
            </div>
          </div>
        )} */}
      </aside>
    </>
  );
}
