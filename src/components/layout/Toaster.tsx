"use client";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { subscribeToasts } from "@/lib/toasts";
import { cn } from "@/lib/utils";
import type { NotificationItem } from "@/types";

interface Toast extends NotificationItem {
  leaving?: boolean;
}

/** Left rule = semantic signal (§5.6): 5 SlaWarning, 6 SlaBreached, else info. */
const TOAST_ACCENT: Record<number, string> = {
  5: "border-l-warning-fill",
  6: "border-l-destructive",
};
const TOAST_ICON: Record<number, string> = {
  5: "bg-warning-soft text-warning-fill",
  6: "bg-destructive-soft text-destructive",
};

/** Bottom-right toasts fed by the SignalR bus — slide in, auto-dismiss in 6s. */
export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const unsubscribe = subscribeToasts((notification) => {
      const id = notification.id;
      setToasts((previous) => [{ ...notification }, ...previous].slice(0, 4));
      timers.push(setTimeout(() => {
        setToasts((previous) => previous.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      }, 5400));
      timers.push(setTimeout(() => {
        setToasts((previous) => previous.filter((t) => t.id !== id));
      }, 6000));
    });
    return () => {
      unsubscribe();
      timers.forEach(clearTimeout);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-toast flex w-80 flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-lg border border-l-4 border-border bg-surface p-3 shadow-e1 transition-[opacity,transform] duration-(--motion-overlay-in)",
            TOAST_ACCENT[toast.type] ?? "border-l-info-fg",
          )}
          style={{ opacity: toast.leaving ? 0 : 1, transform: toast.leaving ? "translateY(8px)" : "none" }}
        >
          <span className={cn(
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
            TOAST_ICON[toast.type] ?? "bg-neutral-soft text-neutral-fg",
          )}>
            <BellRing className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-text">{toast.title}</p>
            <p className="break-words text-xs text-text-secondary">{toast.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
