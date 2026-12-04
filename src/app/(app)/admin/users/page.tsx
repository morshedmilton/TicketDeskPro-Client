"use client";

import { FormEvent, useEffect, useState } from "react";
import { Loader2, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { usersApi } from "@/lib/admin";
import { ConfirmDialog } from "@/components/tickets/ConfirmDialog";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { Button, Card, CardTitle, Input, Label } from "@/lib/ui-helpers";
import type { UserAdmin } from "@/types";

const ALL_ROLES = ["Customer", "Agent", "Admin", "SuperAdmin"];

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [editing, setEditing] = useState<UserAdmin | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<UserAdmin | null>(null);
  const { data, error: loadError, isLoading, refetch } = useQuery(() => usersApi.list({ search: debouncedSearch, limit: 50 }), [debouncedSearch]);

  // 300ms debounce — one request per pause, not per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function guard(action: () => Promise<unknown>) {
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

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const roles = ALL_ROLES.filter((role) => form.get(`role-${role}`));
    const ok = await guard(() =>
      usersApi.create({
        email: String(form.get("email")),
        password: String(form.get("password")),
        firstName: String(form.get("firstName")),
        lastName: String(form.get("lastName")),
        phone: String(form.get("phone") || "") || null,
        roles,
      }),
    );
    if (ok) {
      setCreating(false);
      setEditing(null);
    }
  }

  async function onUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const roles = ALL_ROLES.filter((role) => form.get(`role-${role}`));
    const ok = await guard(() =>
      usersApi.update(editing.id, {
        firstName: String(form.get("firstName")),
        lastName: String(form.get("lastName")),
        phone: String(form.get("phone") || "") || null,
        isActive: form.get("isActive") === "on",
        roles,
      }),
    );
    if (ok) {
      setEditing(null);
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text">Users</h1>
          <p className="text-sm text-text-muted">Accounts, roles and access. SuperAdmins cannot be deleted.</p>
        </div>
        <Button variant="action" onClick={() => { setCreating(true); setEditing(null); }}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Invite user
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="user-search">Search users</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <Input id="user-search" placeholder="Name, email or phone…" className="pl-9 pr-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-sm text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="text-xs text-text-muted">Showing up to 50 matches.</p>
      </div>
      {(loadError || error) && (
        <InlineError message={(loadError ?? error)!} onRetry={loadError ? refetch : undefined} />
      )}

      {isLoading ? (
        <ListSkeleton rows={5} label="Loading users…" />
      ) : loadError ? null : (
      <Card className="settle overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Users and roles</caption>
          <thead>
            <tr className="h-10 border-b border-border bg-surface-raised">
              <th scope="col" className="px-4 py-2 text-2xs font-semibold uppercase text-neutral-fg">User</th>
              <th scope="col" className="px-4 py-2 text-2xs font-semibold uppercase text-neutral-fg">Roles</th>
              <th scope="col" className="px-4 py-2 text-2xs font-semibold uppercase text-neutral-fg">Status</th>
              <th scope="col" className="px-4 py-2 text-2xs font-semibold uppercase text-neutral-fg">Joined</th>
              <th scope="col" className="px-4 py-2 text-right text-2xs font-semibold uppercase text-neutral-fg">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((user) => (
              <tr key={user.id} className="h-11 border-b border-divider last:border-b-0">
                <td className="px-4 py-2">
                  <p className="font-medium text-text">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-text-muted">{user.email}</p>
                </td>
                <td className="px-4 py-2 text-text-secondary">{user.roles.join(", ")}</td>
                <td className="px-4 py-2">
                  {user.deletedAt ? (
                    <span className="inline-flex h-5 items-center rounded-sm bg-destructive-soft px-2 text-2xs font-semibold text-destructive">Deleted</span>
                  ) : (
                    <span className={`inline-flex h-5 items-center rounded-sm px-2 text-2xs font-semibold ${user.isActive ? "bg-success-soft text-success-fg" : "bg-neutral-soft text-neutral-fg"}`}>
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2 tabular-nums text-text-muted">{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => { setEditing(user); setCreating(false); }}>Edit</Button>
                    {user.deletedAt ? (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => guard(() => usersApi.restore(user.id))}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Restore
                      </Button>
                    ) : user.isActive ? (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => guard(() => usersApi.update(user.id, { firstName: user.firstName, lastName: user.lastName, phone: user.phone, isActive: false, roles: null }))}>
                        Deactivate
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => guard(() => usersApi.update(user.id, { firstName: user.firstName, lastName: user.lastName, phone: user.phone, isActive: true, roles: null }))}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reactivate
                      </Button>
                    )}
                    {!user.deletedAt && !user.roles.includes("SuperAdmin") && (
                      <Button size="sm" variant="ghost" aria-label={`Delete ${user.firstName} ${user.lastName}`} disabled={busy} onClick={() => setConfirmDelete(user)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {(data?.items ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-text-muted">No users match this search.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
      )}

      {(creating || editing) && (
        <Card>
          <CardTitle>{creating ? "Invite user" : `Edit ${editing!.firstName}`}</CardTitle>
          <form key={editing?.id ?? "create"} onSubmit={creating ? onCreate : onUpdate} className="mt-4 grid gap-4 sm:grid-cols-2">
            {creating && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email <span className="text-destructive" aria-hidden="true">*</span></Label>
                  <Input id="email" name="email" type="email" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Temporary password <span className="text-destructive" aria-hidden="true">*</span></Label>
                  <Input id="password" name="password" type="password" required />
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First name <span className="text-destructive" aria-hidden="true">*</span></Label>
              <Input id="firstName" name="firstName" required defaultValue={editing?.firstName} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last name <span className="text-destructive" aria-hidden="true">*</span></Label>
              <Input id="lastName" name="lastName" required defaultValue={editing?.lastName} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={editing?.phone ?? ""} />
            </div>
            <fieldset className="space-y-3 sm:col-span-2">
              <legend className="text-sm font-medium text-text">Roles</legend>
              <RoleBoxes selected={editing?.roles ?? ["Customer"]} />
            </fieldset>
            {editing && (
              <label className="flex items-center gap-2 text-sm font-medium text-text sm:col-span-2 pointer-coarse:min-h-11">
                <input type="checkbox" name="isActive" defaultChecked={editing.isActive} className="h-4.5 w-4.5 rounded-sm border-border accent-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" />
                Account active
              </label>
            )}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</Button>
              <Button type="submit" variant="secondary" disabled={busy} aria-busy={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {creating ? "Create user" : "Save changes"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete ${confirmDelete?.firstName ?? "user"}?`}
        body="The account is soft-deleted and can be restored by an admin."
        confirmLabel="Delete user"
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          const user = confirmDelete;
          if (!user) return;
          await guard(() => usersApi.remove(user.id));
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}

function RoleBoxes({ selected }: { selected: string[] }) {
  return (
    <div className="flex flex-wrap gap-3">
      {ALL_ROLES.map((role) => (
        <label key={role} className="flex items-center gap-1.5 text-sm font-medium text-text">
          <input type="checkbox" name={`role-${role}`} defaultChecked={selected.includes(role)} className="h-4.5 w-4.5 rounded-sm border-border accent-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" />
          {role}
        </label>
      ))}
    </div>
  );
}
