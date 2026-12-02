"use client";

import { LifeBuoy } from "lucide-react";
import { useEffect } from "react";
import { API_BASE_URL } from "@/lib/api";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  // Warm-up ping (fire-and-forget): GET the dependency-free /health/healthz once
  // on mount so Render starts waking while the user reads/types — by click time
  // the instance is warm/warming. Swallowed errors, ~5s own timeout, never
  // blocks UI, never touches DB/Redis (healthz is liveness-only → no Neon burn).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    fetch(`${API_BASE_URL}/health/healthz`, { method: "GET", signal: controller.signal })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted to-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <LifeBuoy className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold">TicketDesk Pro</h1>
          <p className="text-sm text-muted-foreground">Enterprise support, organized.</p>
        </div>
        {children}
      </div>
    </main>
  );
}
