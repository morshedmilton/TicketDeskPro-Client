"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    router.replace(isAuthenticated ? "/dashboard" : "/login");
  }, [isAuthenticated, isLoading, router]);

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-bg"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <p className="text-sm text-text-muted">Loading TicketDesk Pro…</p>
    </main>
  );
}
