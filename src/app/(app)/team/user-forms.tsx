"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog, Field, FormError, useSubmit } from "@/components/dialog";
import { api } from "@/lib/client";
import { LABELS, ROLES, type Role } from "@/lib/constants";

export function NewUser() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, onSubmit } = useSubmit(async (values) => {
    await api("/users", "POST", values);
    setOpen(false);
    router.refresh();
  });
  const fields = error?.fields ?? {};
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} aria-hidden /> Add person</button>
      {open && (
        <Dialog title="Add person" onClose={() => setOpen(false)}>
          <form onSubmit={onSubmit} className="grid gap-4">
            <Field label="Name" error={fields.name}><input className="field" name="name" required maxLength={120} /></Field>
            <Field label="Email" error={fields.email}><input className="field" name="email" type="email" required autoComplete="off" /></Field>
            <Field label="Temporary password, 10+ characters" error={fields.password}>
              <input className="field" name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" />
            </Field>
            <Field label="Role" error={fields.role}>
              <select className="field" name="role" defaultValue="member">{ROLES.map((r) => <option key={r} value={r}>{LABELS[r]}</option>)}</select>
            </Field>
            <FormError error={error} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={pending}>{pending ? "Adding…" : "Add person"}</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

export function UserAccess({ user }: { user: { id: string; name: string; role: Role; active: boolean } }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function update(change: { role?: Role; active?: boolean }) {
    setPending(true);
    setError(null);
    try {
      await api(`/users/${user.id}`, "PATCH", change);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {error && <span role="alert" className="text-danger">{error}</span>}
      {!user.active && <span className="text-muted">No access</span>}
      <select className="field w-auto" aria-label={`Role of ${user.name}`} value={user.role} disabled={pending} onChange={(e) => update({ role: e.target.value as Role })}>
        {ROLES.map((r) => <option key={r} value={r}>{LABELS[r]}</option>)}
      </select>
      <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => update({ active: !user.active })}>
        {user.active ? "Deactivate" : "Restore access"}
      </button>
    </div>
  );
}
