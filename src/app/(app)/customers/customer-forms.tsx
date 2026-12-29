"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDelete, Dialog, Field, FormError, useSubmit } from "@/components/dialog";
import { api } from "@/lib/client";
import { CUSTOMER_STATUSES, LABELS } from "@/lib/constants";
import type { Customer } from "@/lib/queries";

function CustomerDialog({ customer, onClose }: { customer?: Customer; onClose: () => void }) {
  const router = useRouter();
  const { pending, error, onSubmit } = useSubmit(async (values) => {
    if (customer) await api(`/customers/${customer.id}`, "PATCH", values);
    else await api("/customers", "POST", values);
    onClose();
    router.refresh();
  });
  const fields = error?.fields ?? {};
  return (
    <Dialog title={customer ? "Edit customer" : "New customer"} onClose={onClose}>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" error={fields.company}>
          <input className="field" name="company" required maxLength={160} defaultValue={customer?.company} />
        </Field>
        <Field label="Contact name" error={fields.name}>
          <input className="field" name="name" required maxLength={120} defaultValue={customer?.name} />
        </Field>
        <Field label="Email" error={fields.email}>
          <input className="field" name="email" type="email" required defaultValue={customer?.email} />
        </Field>
        <Field label="Phone" error={fields.phone}>
          <input className="field" name="phone" type="tel" maxLength={40} defaultValue={customer?.phone} />
        </Field>
        <Field label="Status" error={fields.status}>
          <select className="field" name="status" defaultValue={customer?.status ?? "lead"}>
            {CUSTOMER_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
          </select>
        </Field>
        <Field label="Monthly value, USD" error={fields.monthlyValue}>
          <input className="field" name="monthlyValue" type="number" min={0} max={10000000} step={1} defaultValue={customer?.monthlyValue ?? 0} />
        </Field>
        <Field label="Notes" error={fields.notes} className="sm:col-span-2">
          <textarea className="field" name="notes" rows={3} maxLength={4000} defaultValue={customer?.notes} />
        </Field>
        <div className="grid gap-4 sm:col-span-2">
          <FormError error={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : customer ? "Save changes" : "Add customer"}</button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

export function NewCustomer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} aria-hidden /> New customer</button>
      {open && <CustomerDialog onClose={() => setOpen(false)} />}
    </>
  );
}

export function CustomerActions({ customer, canDelete }: { customer: Customer; canDelete: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex justify-end">
      <button type="button" className="icon-btn" aria-label={`Edit ${customer.company}`} onClick={() => setOpen("edit")}><Pencil size={16} /></button>
      {canDelete && (
        <button type="button" className="icon-btn hover:text-danger" aria-label={`Delete ${customer.company}`} onClick={() => setOpen("delete")}><Trash2 size={16} /></button>
      )}
      {open === "edit" && <CustomerDialog customer={customer} onClose={close} />}
      {open === "delete" && (
        <ConfirmDelete
          title={`Delete ${customer.company}?`}
          text="This cannot be undone. The customer's tasks are kept, but no longer linked to a customer."
          onClose={close}
          onConfirm={async () => {
            await api(`/customers/${customer.id}`, "DELETE");
            close();
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
