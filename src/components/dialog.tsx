"use client";

import { X } from "lucide-react";
import { useCallback, useId, useState, type FormEvent, type ReactNode } from "react";
import { RequestError } from "@/lib/client";

/** Mount it to open, unmount it to close. The native dialog provides focus trapping and Esc. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const open = useCallback((el: HTMLDialogElement | null) => {
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={open}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg bg-surface p-0 text-ink"
    >
      <div className="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="font-semibold">{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

/** Form state shared by every dialog: pending flag, server errors, per-field messages. */
export function useSubmit(action: (values: Record<string, string>) => Promise<unknown>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setPending(true);
    setError(null);
    try {
      await action(values);
    } catch (e) {
      setError(e instanceof RequestError ? e : new RequestError("Something went wrong"));
    } finally {
      setPending(false);
    }
  }
  return { pending, error, onSubmit };
}

export function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`grid content-start gap-1.5 text-sm ${className ?? ""}`}>
      <span className="font-medium">{label}</span>
      {children}
      {error && <span className="text-danger">{error}</span>}
    </label>
  );
}

export function FormError({ error }: { error: RequestError | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{error.message}</p>;
}

export function ConfirmDelete({ title, text, onConfirm, onClose }: { title: string; text: string; onConfirm: () => Promise<unknown>; onClose: () => void }) {
  const { pending, error, onSubmit } = useSubmit(onConfirm);
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="grid gap-4">
        <p className="text-sm text-muted">{text}</p>
        <FormError error={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>
        </div>
      </form>
    </Dialog>
  );
}
