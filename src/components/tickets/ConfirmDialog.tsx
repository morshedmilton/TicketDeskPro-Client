"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-modal-scrim bg-scrim" onClick={onCancel} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-body"
        className="fixed left-1/2 top-1/2 z-modal w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-surface p-6 shadow-e2"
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
