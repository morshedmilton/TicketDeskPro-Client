"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input, Label } from "@/lib/ui-helpers";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  /** Typed confirmation phrase (§6: ticket delete requires typed/again confirm). */
  requireText?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Minimal destructive confirmation: flat scrim, e2 modal, Escape/scrim cancel,
 *  confirm is destructive red and never orange (HARD 6). */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  requireText,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    return () => triggerRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  // 2.4.11: keep Tab/Shift+Tab inside the dialog while it is modal.
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-modal-scrim bg-scrim" onClick={onCancel} aria-hidden="true" />
      <div
        ref={dialogRef}
        onKeyDown={onKeyDown}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-body"
        className="fixed left-1/2 top-1/2 z-modal w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-surface p-6 shadow-e2"
      >
        <h2 id="confirm-dialog-title" className="text-lg font-semibold text-text">{title}</h2>
        <p id="confirm-dialog-body" className="mt-2 text-sm text-text-secondary">{body}</p>

        {requireText && (
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="confirm-dialog-input">
              Type <span className="font-mono text-text">{requireText}</span> to confirm
            </Label>
            <Input
              id="confirm-dialog-input"
              autoComplete="off"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} autoFocus>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy || (!!requireText && typed !== requireText)}
            aria-busy={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </>
  );
}
