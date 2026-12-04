"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Lock, Pencil, Send, Shield, Trash2 } from "lucide-react";
import { PriorityBadge, SlaBar, StatusBadge, statusLabel } from "@/components/tickets/Badges";
import { ConfirmDialog } from "@/components/tickets/ConfirmDialog";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { selectClass, textareaClass } from "@/components/tickets/fields";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { catalogApi } from "@/lib/admin";
import { downloadAttachment, ticketsApi } from "@/lib/tickets";
import { Button, Card, CardTitle, Input, Label } from "@/lib/ui-helpers";
import { cn } from "@/lib/utils";
import type { TicketDetail, TicketPriority, TicketStatus } from "@/types";

const TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  Open: ["InProgress"],
  InProgress: ["AwaitingCustomer", "Resolved"],
  AwaitingCustomer: ["CustomerReplied"],
  CustomerReplied: ["InProgress"],
  Resolved: ["Closed", "Reopened"],
  Reopened: ["InProgress"],
  Closed: [],
};

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>();
  const ticketId = params.id;
  const { user } = useAuth();
  const isAgentLike = useMemo(
    () => (user?.roles ?? []).some((r) => r === "Agent" || r === "Admin" || r === "SuperAdmin"),
    [user?.roles],
  );
  const isAdmin = useMemo(
    () => (user?.roles ?? []).some((r) => r === "Admin" || r === "SuperAdmin"),
    [user?.roles],
  );

  const [version, setVersion] = useState(0); // manual refetch trigger for real-time updates
  const [editingMeta, setEditingMeta] = useState(false);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: "force-close" }
    | { kind: "delete" }
    | { kind: "delete-attachment"; fileId: string; fileName: string }
    | null
  >(null);
  const { data: ticket, error, refetch: refetchTicket } = useQuery<TicketDetail>(() => ticketsApi.get(ticketId), [ticketId, version]);
  const { data: messages, isLoading: messagesLoading, error: messagesError, refetch: refetchMessages } = useQuery(() => ticketsApi.messages(ticketId, { limit: 100 }), [ticketId, version]);
  const { data: attachments, isLoading: attachmentsLoading, error: attachmentsError, refetch: refetchAttachments } = useQuery(() => ticketsApi.attachments(ticketId), [ticketId, version]);

  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Real-time: any SignalR event bumps our version -> every query refetches.
  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    window.addEventListener("tdp-toast", listener);
    return () => window.removeEventListener("tdp-toast", listener);
  }, []);

  // Attachment uploads can partially fail after the ticket is already created
  // (new/page.tsx stores the warning); surface it once, then clear it.
  useEffect(() => {
    const warning = window.sessionStorage.getItem("tdp-upload-warning");
    if (warning) {
      setUploadWarning(warning);
      window.sessionStorage.removeItem("tdp-upload-warning");
    }
  }, []);

  async function guard(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      setVersion((v) => v + 1);
    } catch (err) {
      setActionError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function onReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await guard(async () => {
      await ticketsApi.addMessage(ticketId, reply, isInternal);
      setReply("");
      setIsInternal(false);
    });
  }

  if (error) return <InlineError message={error} onRetry={refetchTicket} />;
  if (!ticket) return <ListSkeleton label="Loading ticket…" rows={5} />;

  // Agents follow the full state machine; a customer gets exactly the BR-016 move:
  // their own ticket sitting in AwaitingCustomer -> CustomerReplied.
  const allowedTransitions: TicketStatus[] = isAgentLike
    ? TRANSITIONS[ticket.status]
    : ticket.status === "AwaitingCustomer" && ticket.createdById === user?.id
      ? ["CustomerReplied"]
      : [];
  const canEditMetadata = isAgentLike && (ticket.status === "Open" || ticket.status === "InProgress");

  // Destructive actions go through the confirmation dialog; ticket delete needs the typed phrase.
  async function confirmDestructive() {
    const action = confirmAction;
    if (!action || !ticket) return;
    if (action.kind === "force-close") {
      await guard(async () => {
        await ticketsApi.changeStatus(ticket.id, ticket.etag, "Closed", "Force closed by admin");
      });
    } else if (action.kind === "delete") {
      await guard(async () => {
        await ticketsApi.softDelete(ticket.id);
        window.location.href = "/tickets";
      });
    } else {
      await guard(async () => {
        await ticketsApi.deleteAttachment(ticket.id, action.fileId);
      });
    }
    setConfirmAction(null);
  }

  return (
    <div className="settle grid gap-6 lg:grid-cols-3">
      {/* ---------- thread column ---------- */}
      <div className="space-y-4 lg:col-span-2">
        {uploadWarning && (
          <div role="status" className="rounded-md border border-warning-fill bg-warning-soft px-3 py-2 text-xs text-warning-fg">
            {uploadWarning}
          </div>
        )}
        <Link
          href="/tickets"
          className="inline-flex min-h-6 w-fit items-center gap-1 rounded-sm text-sm font-medium text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Back to tickets
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs leading-5 tabular-nums text-text-muted">{ticket.ticketNumber}</span>
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
        <h1 className="text-2xl font-bold text-text">{ticket.title}</h1>
        <p className="max-w-[72ch] whitespace-pre-wrap text-md text-text">{ticket.description}</p>

        <Card className="p-5">
          <h2 className="mb-3 text-xl font-semibold text-text">Conversation</h2>
          {messagesError ? (
            <InlineError message={messagesError} onRetry={refetchMessages} />
          ) : messagesLoading ? (
            <ListSkeleton rows={3} label="Loading messages…" />
          ) : (
            <ul className="space-y-3">
              {(messages?.items ?? []).map((message) => (
                <li
                  key={message.id}
                  className={cn(
                    "rounded-md p-3 text-md",
                    message.isInternal ? "border border-border bg-surface-raised" : "bg-surface-raised",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-2xs">
                    <span className="font-semibold text-text">
                      {message.createdByName}
                      {message.isInternal && (
                        <span className="ml-2 inline-flex h-5 items-center gap-1 rounded-sm bg-neutral-soft px-2 font-semibold text-neutral-fg">
                          <Lock className="h-4 w-4" aria-hidden="true" /> Internal
                        </span>
                      )}
                    </span>
                    <span className="tabular-nums text-text-muted">{new Date(message.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </li>
              ))}
              {(messages?.items ?? []).length === 0 && (
                <li className="py-4 text-center text-sm text-text-muted">No messages yet — say hello.</li>
              )}
            </ul>
          )}

          <form onSubmit={onReply} className="mt-4 space-y-3 border-t border-divider pt-4">
            <Label htmlFor="reply">Your reply <span className="text-destructive" aria-hidden="true">*</span></Label>
            <textarea
              id="reply"
              rows={3}
              required
              maxLength={5000}
              placeholder="Type a reply…"
              className={textareaClass}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
            {isAgentLike && (
              <label className="flex items-center gap-2 text-sm font-medium text-text pointer-coarse:min-h-11">
                <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="h-4.5 w-4.5 rounded-sm border-border accent-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" />
                <Shield className="h-4 w-4 text-text-muted" aria-hidden="true" />
                Internal note — hidden from the customer
              </label>
            )}
            <Button
              type="submit"
              variant={isAgentLike ? "secondary" : "action"}
              disabled={busy || reply.trim().length === 0}
              aria-busy={busy}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {isInternal ? "Add note" : "Send reply"}
            </Button>
          </form>
        </Card>
      </div>

      {/* ---------- sidebar ---------- */}
      <div className="order-first space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
        <Card className="space-y-4">
          <div>
            <CardTitle>SLA</CardTitle>
            <p className="text-sm text-text-muted">Deadlines set when the ticket was created.</p>
          </div>
          <SlaBar sla={ticket.sla} createdAt={ticket.createdAt} />
        </Card>

        <Card className="space-y-4">
          <CardTitle>Details</CardTitle>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2"><dt className="text-text-muted">Category</dt><dd className="font-medium text-text">{ticket.categoryName}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-text-muted">Created by</dt><dd className="font-medium text-text">{ticket.createdByName}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-text-muted">Assigned to</dt><dd className="font-medium text-text">{ticket.assignedToName ?? "Unassigned"}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-text-muted">Created</dt><dd className="font-medium tabular-nums text-text">{new Date(ticket.createdAt).toLocaleString()}</dd></div>
            {ticket.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {ticket.tags.map((tag) => (
                  <span key={tag} className="inline-flex h-6 items-center rounded-sm bg-neutral-soft px-2 text-2xs font-semibold text-neutral-fg">{tag}</span>
                ))}
              </div>
            )}
          </dl>
        </Card>

        {isAgentLike && (
          <Card className="space-y-3">
            <CardTitle>Actions</CardTitle>

            {allowedTransitions.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-text">Move to</p>
                <div className="flex flex-wrap gap-2">
                  {allowedTransitions.map((status, index) => (
                    <Button
                      key={status}
                      size="sm"
                      variant={index === 0 ? "action" : "outline"}
                      disabled={busy}
                      onClick={() =>
                        guard(async () => {
                          await ticketsApi.changeStatus(ticket.id, ticket.etag, status);
                        })
                      }
                    >
                      {statusLabel(status)}
                    </Button>
                  ))}
                  {ticket.status !== "Closed" && isAdmin && (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => setConfirmAction({ kind: "force-close" })}
                    >
                      Force close
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="assignee">Assign to</Label>
              <Input
                id="assignee"
                placeholder="Agent user id (from admin > users)"
                disabled={busy}
                onKeyDown={async (e) => {
                  if (e.key === "Enter" && e.currentTarget.value.trim()) {
                    const value = e.currentTarget.value.trim();
                    await guard(async () => {
                      await ticketsApi.assign(ticket.id, ticket.etag, value);
                    });
                  }
                }}
              />
              <p className="text-xs text-text-muted">Press Enter to assign. Claim your own ticket to start working (status moves to In Progress).</p>
            </div>

            {canEditMetadata && (
              <Button size="sm" variant="outline" onClick={() => setEditingMeta((v) => !v)}>
                <Pencil className="h-4 w-4" aria-hidden="true" /> {editingMeta ? "Close editor" : "Edit metadata"}
              </Button>
            )}
            {!canEditMetadata && ticket.status !== "Closed" && (
              <p className="text-xs text-text-muted">Metadata is locked once the ticket leaves Open/In Progress.</p>
            )}
            {isAdmin && ticket.status !== "Closed" && (
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => setConfirmAction({ kind: "delete" })}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Soft delete ticket
              </Button>
            )}
          </Card>
        )}

        {canEditMetadata && editingMeta && (
          <MetadataEditForm
            key={`${ticket.id}-${ticket.etag}`}
            ticket={ticket}
            onCancel={() => setEditingMeta(false)}
            onSave={async (data) => {
              await guard(async () => {
                await ticketsApi.update(ticket.id, ticket.etag, data);
                setEditingMeta(false);
              });
            }}
          />
        )}

        {attachmentsError ? (
          <Card>
            <CardTitle>Files</CardTitle>
            <div className="mt-3"><InlineError message={attachmentsError} onRetry={refetchAttachments} /></div>
          </Card>
        ) : attachmentsLoading ? (
          <Card>
            <CardTitle>Files</CardTitle>
            <div className="mt-3"><ListSkeleton rows={2} label="Loading files…" /></div>
          </Card>
        ) : (attachments?.length ?? 0) > 0 ? (
          <Card>
            <CardTitle>Files</CardTitle>
            <ul className="mt-3 space-y-2">
              {(attachments ?? []).map((file) => (
                <li key={file.id} className="flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    className="flex min-h-6 min-w-0 cursor-pointer items-center gap-2 rounded-sm text-left text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    onClick={() => guard(() => downloadAttachment(ticket.id, file.id, file.fileName))}
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{file.fileName}</span>
                  </button>
                  {user?.id === file.uploadedById && ticket.status !== "Resolved" && ticket.status !== "Closed" && (
                    <button
                      type="button"
                      aria-label={`Delete ${file.fileName}`}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm p-1 text-text-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-11 pointer-coarse:w-11"
                      onClick={() => setConfirmAction({ kind: "delete-attachment", fileId: file.id, fileName: file.fileName })}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {actionError && <InlineError message={actionError} />}

        <ConfirmDialog
          open={confirmAction !== null}
          title={
            confirmAction?.kind === "force-close"
              ? "Force close this ticket?"
              : confirmAction?.kind === "delete"
                ? "Delete this ticket?"
                : confirmAction?.kind === "delete-attachment"
                  ? `Delete ${confirmAction.fileName}?`
                  : ""
          }
          body={
            confirmAction?.kind === "force-close"
              ? "The ticket moves to Closed. This cannot be undone here."
              : confirmAction?.kind === "delete"
                ? "The ticket is removed from every list. Type DELETE to confirm."
                : "The file is removed from this ticket."
          }
          confirmLabel={
            confirmAction?.kind === "force-close"
              ? "Force close"
              : confirmAction?.kind === "delete"
                ? "Delete ticket"
                : "Delete file"
          }
          requireText={confirmAction?.kind === "delete" ? "DELETE" : undefined}
          busy={busy}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => void confirmDestructive()}
        />
      </div>
    </div>
  );
}

// ---------- inline metadata editor (US-2.05: Open/In Progress only) ----------

interface MetadataEditData {
  title: string;
  description: string;
  priority: TicketPriority;
  categoryId: string;
}

function MetadataEditForm({
  ticket,
  onSave,
  onCancel,
}: {
  ticket: TicketDetail;
  onSave: (data: MetadataEditData) => Promise<void>;
  onCancel: () => void;
}) {
  const { data: categories, error: categoriesError, isLoading: categoriesLoading, refetch: refetchCategories } = useQuery(() => catalogApi.categories(), []);
  const [form, setForm] = useState<MetadataEditData>({
    title: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    categoryId: ticket.categoryId,
  });
  const [saving, setSaving] = useState(false);

  return (
    <Card className="space-y-3">
      <CardTitle>Edit metadata</CardTitle>
      <div className="space-y-1.5">
        <Label htmlFor="meta-title">Title</Label>
        <Input
          id="meta-title"
          minLength={5}
          maxLength={200}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="meta-desc">Description</Label>
        <textarea
          id="meta-desc"
          rows={4}
          maxLength={5000}
          value={form.description}
          className={textareaClass}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="meta-priority">Priority</Label>
          <select
            id="meta-priority"
            value={form.priority}
            className={selectClass}
            onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}
          >
            {(["Low", "Medium", "High", "Urgent"] as TicketPriority[]).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="meta-category">Category</Label>
          <select
            id="meta-category"
            value={form.categoryId}
            disabled={!categories}
            className={selectClass}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="">
              {categoriesError ? "Categories unavailable" : categoriesLoading ? "Loading categories…" : "Choose a category…"}
            </option>
            {(categories ?? []).filter((c) => c.isActive).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {categoriesError && <InlineError message={categoriesError} onRetry={refetchCategories} />}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={saving}
          aria-busy={saving}
          onClick={async () => {
            setSaving(true);
            await onSave(form);
            setSaving(false);
          }}
        >
          Save changes
        </Button>
      </div>
    </Card>
  );
}
