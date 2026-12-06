"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { userInitials } from "@/features/navigation/format";
import {
  generalNavigation,
  getAdminNavigation,
  isNavigationItemActive,
  workspaceNavigation,
  type NavigationItem,
} from "@/features/navigation/navigation-config";
import type { SidebarUser } from "@/features/navigation/types";
import { cn } from "@/lib/utils";
import type { WorkspaceSummary } from "@/server/workspaces/workspace-service";

type SidebarContentProps = {
  user: SidebarUser;
  workspace: WorkspaceSummary | null;
  collapsed: boolean;
  sidebarId: string;
  unreadCount: number;
  onToggleCollapse?: () => void;
  onClose?: () => void;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
};

type NavigationGroupProps = {
  title: string;
  items: NavigationItem[];
  collapsed: boolean;
  unreadCount?: number;
  onNavigate?: () => void;
};

function NavigationGroup({
  title,
  items,
  collapsed,
  unreadCount = 0,
  onNavigate,
}: NavigationGroupProps) {
  const pathname = usePathname();

  return (
    <section className="space-y-1">
      <h2
        className={cn(
          "px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
          collapsed && "sr-only",
        )}
      >
        {title}
      </h2>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isNavigationItemActive(item, pathname);

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  collapsed && "justify-center px-2",
                  active
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                {!collapsed ? (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{item.label}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                ) : null}
                {item.id === "notifications" && unreadCount > 0 ? (
                  <>
                    <span className="sr-only">{unreadCount} unread notifications</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground",
                        collapsed ? "absolute right-0.5 top-0.5" : "ml-auto",
                      )}
                    >
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SidebarContent({
  user,
  workspace,
  collapsed,
  sidebarId,
  unreadCount,
  onToggleCollapse,
  onClose,
  closeButtonRef,
}: SidebarContentProps) {
  const adminItems = getAdminNavigation(user.platformRole);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-border/70 px-4",
          collapsed && "justify-center px-2",
        )}
      >
        <Link
          href="/dashboard"
          onClick={onClose}
          title={collapsed ? "CareerOS dashboard" : undefined}
          className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass aria-hidden="true" className="h-5 w-5" />
          </span>
          {!collapsed ? (
            <span className="truncate text-sm font-semibold tracking-tight">CareerOS</span>
          ) : null}
        </Link>

        {!collapsed && onToggleCollapse ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            aria-controls={sidebarId}
            aria-expanded={true}
            title="Collapse sidebar"
            className="ml-auto"
          >
            <PanelLeftClose aria-hidden="true" className="h-4 w-4" />
          </Button>
        ) : null}

        {onClose ? (
          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close navigation"
            title="Close navigation"
            className={collapsed ? "ml-auto" : ""}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
        {collapsed && onToggleCollapse ? (
          <div className="pb-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              aria-controls={sidebarId}
              aria-expanded={false}
              title="Expand sidebar"
              className="w-full"
            >
              <PanelLeftOpen aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        ) : null}

        <nav aria-label="Primary navigation" className="space-y-6">
          <NavigationGroup
            title="Workspace"
            items={workspaceNavigation}
            collapsed={collapsed}
            unreadCount={unreadCount}
            onNavigate={onClose}
          />
          <NavigationGroup
            title="General"
            items={generalNavigation}
            collapsed={collapsed}
            onNavigate={onClose}
          />
          {adminItems.length > 0 ? (
            <NavigationGroup
              title="Admin"
              items={adminItems}
              collapsed={collapsed}
              onNavigate={onClose}
            />
          ) : null}
        </nav>
      </div>

      <footer className={cn("shrink-0 space-y-3 border-t border-border/70 p-3", collapsed && "p-2")}>
        <div
          className={cn(
            "rounded-lg border border-border/70 bg-muted/30 p-3",
            collapsed && "flex justify-center p-2",
          )}
          title={workspace ? `${workspace.name} · ${workspace.typeLabel}` : "No active workspace"}
        >
          <Building2 aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          {!collapsed ? (
            <div className="mt-2 min-w-0">
              <p className="truncate text-sm font-medium">{workspace?.name ?? "No workspace"}</p>
              <p className="truncate text-xs text-muted-foreground">
                {workspace?.typeLabel ?? "No active workspace"}
              </p>
            </div>
          ) : null}
        </div>

        <div className={cn("flex items-center gap-3", collapsed && "flex-col")}>
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary"
            title={user.email}
          >
            {userInitials(user)}
          </span>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name || "CareerOS user"}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          ) : null}
          <ThemeToggle />
          <SignOutButton compact />
        </div>
      </footer>
    </div>
  );
}
