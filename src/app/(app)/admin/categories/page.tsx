"use client";

import { FormEvent, useState } from "react";
import { Loader2, Plus, Tag as TagIcon, Trash2 } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { catalogApi } from "@/lib/admin";
import { ConfirmDialog } from "@/components/tickets/ConfirmDialog";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { Button, Card, CardTitle, Input, Label } from "@/lib/ui-helpers";

export default function CategoriesPage() {
  const { data: categories, refetch: refetchCategories, error: categoriesError, isLoading: categoriesLoading } = useQuery(() => catalogApi.categories(), []);
  const { data: tags, refetch: refetchTags, error: tagsError, isLoading: tagsLoading } = useQuery(() => catalogApi.tags(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: "category" | "tag"; id: string; name: string } | null>(null);

  async function guard(action: () => Promise<unknown>, refetch: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      refetch();
      return true;
    } catch (err) {
      setError(toApiError(err).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const ok = await guard(() => catalogApi.createCategory({ name: String(form.get("name")), description: String(form.get("description") || "") || null }), refetchCategories);
    if (ok) formElement.reset();
  }

  async function onTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const ok = await guard(() => catalogApi.createTag({ name: String(form.get("name")) }), refetchTags);
    if (ok) formElement.reset();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text">Categories &amp; Tags</h1>
        <p className="text-sm text-text-muted">Labels for the create-ticket form. Deleting a used category is blocked — deactivate it instead.</p>
      </div>

      {error && <InlineError message={error} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Categories</CardTitle>
          {categoriesError ? (
            <div className="mt-3"><InlineError message={categoriesError} onRetry={refetchCategories} /></div>
          ) : categoriesLoading ? (
            <div className="mt-3"><ListSkeleton rows={3} label="Loading categories…" /></div>
          ) : (
          <ul className="settle mt-3 space-y-2">
            {(categories ?? []).map((category) => (
              <li key={category.id} className="flex min-h-10 items-center justify-between gap-2 rounded-md bg-surface-raised px-3 py-1.5 text-sm text-text">
                <span className="min-w-0">
                  {category.name}
                  {!category.isActive && <span className="ml-2 inline-flex h-5 items-center rounded-sm border border-border px-2 text-2xs font-semibold text-text-secondary">inactive</span>}
                </span>
                <span className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" disabled={busy}
                    onClick={() => guard(() => catalogApi.updateCategory(category.id, { name: category.name, description: category.description ?? null, isActive: !category.isActive }), refetchCategories)}>
                    {category.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <button type="button" aria-label={`Delete ${category.name}`} disabled={busy}
                    className="flex h-6 w-6 items-center justify-center rounded-sm text-text-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed pointer-coarse:h-11 pointer-coarse:w-11"
                    onClick={() => setConfirmDelete({ kind: "category", id: category.id, name: category.name })}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
            {(categories ?? []).length === 0 && (
              <li className="text-sm text-text-muted">No categories yet.</li>
            )}
          </ul>
          )}
          <form onSubmit={onCategory} className="mt-4 space-y-1.5">
            <Label htmlFor="new-category">New category</Label>
            <div className="flex gap-2">
              <Input id="new-category" name="name" placeholder="e.g. Billing" required />
              <Button type="submit" variant="action" aria-label="Create category" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardTitle>Tags</CardTitle>
          {tagsError ? (
            <div className="mt-3"><InlineError message={tagsError} onRetry={refetchTags} /></div>
          ) : tagsLoading ? (
            <div className="mt-3"><ListSkeleton rows={3} label="Loading tags…" /></div>
          ) : (
          <ul className="settle mt-3 flex flex-wrap gap-2">
            {(tags ?? []).map((tag) => (
              <li key={tag.id} className="inline-flex h-6 items-center gap-1 rounded-sm bg-surface-raised px-2 text-2xs font-semibold text-neutral-fg">
                <TagIcon className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {tag.name}
                <button type="button" aria-label={`Delete ${tag.name}`} disabled={busy}
                  className="flex h-6 w-6 items-center justify-center rounded-sm text-text-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed pointer-coarse:h-11 pointer-coarse:w-11"
                  onClick={() => setConfirmDelete({ kind: "tag", id: tag.id, name: tag.name })}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
            {(tags ?? []).length === 0 && (
              <li className="text-sm text-text-muted">No tags yet.</li>
            )}
          </ul>
          )}
          <form onSubmit={onTag} className="mt-4 space-y-1.5">
            <Label htmlFor="new-tag">New tag</Label>
            <div className="flex gap-2">
              <Input id="new-tag" name="name" placeholder="new-tag" required />
              <Button type="submit" variant="secondary" aria-label="Create tag" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete ${confirmDelete?.name ?? ""}?`}
        body={confirmDelete?.kind === "tag" ? "The tag is removed from the catalog." : "Categories still used by tickets cannot be deleted — deactivate them instead."}
        confirmLabel={confirmDelete?.kind === "tag" ? "Delete tag" : "Delete category"}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          const target = confirmDelete;
          if (!target) return;
          await guard(
            () => (target.kind === "category" ? catalogApi.deleteCategory(target.id) : catalogApi.deleteTag(target.id)),
            target.kind === "category" ? refetchCategories : refetchTags,
          );
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
