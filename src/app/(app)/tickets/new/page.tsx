"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { FileDropzone } from "@/components/tickets/FileDropzone";
import { InlineError } from "@/components/tickets/States";
import { selectClass, textareaClass } from "@/components/tickets/fields";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { catalogApi } from "@/lib/admin";
import { ticketsApi } from "@/lib/tickets";
import { Button, Card, Input, Label } from "@/lib/ui-helpers";
import type { TicketPriority } from "@/types";

const PRIORITIES: TicketPriority[] = ["Low", "Medium", "High", "Urgent"];

export default function NewTicketPage() {
  const router = useRouter();
  const { data: categories, error: categoriesError, isLoading: categoriesLoading, refetch: refetchCategories } = useQuery(() => catalogApi.categories(), []);

  const [form, setForm] = useState({ title: "", description: "", priority: "Medium" as TicketPriority, categoryId: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    let ticket;
    try {
      ticket = await ticketsApi.create({ ...form, categoryId: form.categoryId || categories![0].id });
    } catch (err) {
      setError(toApiError(err).message);
      setIsSubmitting(false);
      return; // nothing was created — safe to fix the form and retry
    }

    // The ticket EXISTS from here on: never let an upload failure trap the user in
    // a form that would create a duplicate on retry (M9).
    const results = await Promise.allSettled(files.map((file) => ticketsApi.uploadAttachment(ticket.id, file)));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed > 0) {
      window.sessionStorage.setItem("tdp-upload-warning", `${failed} file(s) could not be attached — retry from the ticket page.`);
    }
    router.push(`/tickets/${ticket.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text">Submit a Support Request</h1>
        <p className="text-sm text-text-muted">Describe the issue — an agent picks it up right away.</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4" aria-busy={isSubmitting}>
          <div className="space-y-1.5">
            <Label htmlFor="title">Title <span className="text-destructive" aria-hidden="true">*</span></Label>
            <Input id="title" required minLength={5} maxLength={200} placeholder="Cannot login to dashboard" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <p className="text-xs text-text-muted">5–200 characters.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">What happened? <span className="text-destructive" aria-hidden="true">*</span></Label>
            <textarea
              id="description"
              required
              minLength={10}
              maxLength={5000}
              rows={6}
              placeholder="Steps to reproduce, error messages, what you expected…"
              className={textareaClass}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <p className="text-xs text-text-muted">10–5000 characters.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                className={selectClass}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Category <span className="text-destructive" aria-hidden="true">*</span></Label>
              <select
                id="category"
                required
                disabled={!categories}
                className={selectClass}
                value={form.categoryId}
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

          <FileDropzone files={files} onChange={setFiles} />

          {error && <InlineError message={error} />}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
            <Button type="submit" variant="action" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Submit Ticket
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
