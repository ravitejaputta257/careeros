"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, Menu } from "lucide-react";
import { SidebarContent } from "@/features/navigation/components/sidebar-content";
import type { SidebarUser } from "@/features/navigation/types";
import { cn } from "@/lib/utils";
import type { WorkspaceSummary } from "@/server/workspaces/workspace-service";
import { Button } from "@/components/ui/button";

type AppShellProps = {
  children: ReactNode;
  user: SidebarUser;
  workspace: WorkspaceSummary | null;
  unreadCount: number;
};

const COLLAPSE_STORAGE_KEY = "careeros:sidebar-collapsed";
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AppShell({ children, user, workspace, unreadCount }: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === "true");
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const closeMobileNav = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = drawerRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      menuButtonRef.current?.focus();
    };
  }, [mobileOpen]);

  return (
    <div className={cn("min-h-screen bg-muted/10 lg:pl-[17rem]", collapsed && "lg:pl-[4.75rem]")}>
      <aside
        id="app-sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden w-[17rem] border-r border-border/80 bg-background transition-[width] duration-200 lg:flex",
          collapsed && "w-[4.75rem]",
        )}
      >
        <SidebarContent
          user={user}
          workspace={workspace}
          collapsed={collapsed}
          sidebarId="app-sidebar"
          unreadCount={unreadCount}
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/80 bg-background/85 px-4 backdrop-blur lg:hidden">
        <Button
          ref={menuButtonRef}
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-controls="mobile-navigation"
          aria-expanded={mobileOpen}
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </Button>
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold tracking-tight">CareerOS</span>
        </Link>
        <Link
          href="/notifications"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications, no unread items"
          }
          className="relative ml-auto flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </Link>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileNav}
            className="absolute inset-0 h-full w-full cursor-default bg-background/70 backdrop-blur-sm"
          />
          <div
            ref={drawerRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 w-[min(20rem,calc(100vw-3rem))] border-r border-border/80 bg-background shadow-raised outline-none"
          >
            <SidebarContent
              user={user}
              workspace={workspace}
              collapsed={false}
              sidebarId="mobile-navigation"
              unreadCount={unreadCount}
              onClose={closeMobileNav}
              closeButtonRef={closeButtonRef}
            />
          </div>
        </div>
      ) : null}

      <main id="main-content" className="container py-10">
        {children}
      </main>
    </div>
  );
}
