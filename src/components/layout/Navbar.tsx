"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LifeBuoy, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { SidebarNav } from "@/components/layout/Sidebar";
import { Button } from "@/lib/ui-helpers";

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);

  // Drawer closes on Escape; focus returns to the page on scrim/close-button click.
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  return (
    <>
      <header className="sticky top-0 z-navbar border-b border-border bg-surface">
        <div className="flex h-14 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-11 w-11 md:hidden"
              aria-label="Open navigation"
              aria-expanded={navOpen}
              aria-controls="mobile-nav"
              onClick={() => setNavOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-sm font-bold text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              aria-current={pathname === "/dashboard" ? "page" : undefined}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              </span>
              TicketDesk <span className="text-primary">Pro</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <div className="mr-2 hidden text-right sm:block">
                <p className="text-sm font-medium leading-tight text-text">{user.firstName} {user.lastName}</p>
                <p className="text-xs leading-tight text-text-muted">{user.roles.join(" · ")}</p>
              </div>
            )}
            <NotificationBell />
            <Button variant="ghost" size="sm" onClick={logout} aria-label="Sign out">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      {navOpen && (
        <>
          <div
            className="fixed inset-0 z-drawer-scrim bg-scrim md:hidden"
            onClick={() => setNavOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-y-0 left-0 z-drawer w-60 overflow-y-auto border-r border-border bg-surface shadow-e1 md:hidden"
          >
            <div className="flex h-14 items-center justify-between border-b border-divider px-4">
              <span className="text-sm font-semibold text-text">Navigation</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-11 w-11"
                aria-label="Close navigation"
                onClick={() => setNavOpen(false)}
                autoFocus
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            <SidebarNav onNavigate={() => setNavOpen(false)} />
          </aside>
        </>
      )}
    </>
  );
}
