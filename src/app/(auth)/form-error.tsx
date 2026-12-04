import { AlertCircle } from "lucide-react";

/** Inline form error — DESIGN-CONTRACT §5.5 (destructive tint, 13/18, icon). */
export function FormError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive bg-destructive-soft px-3 py-2 text-xs text-destructive"
    >
      <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
