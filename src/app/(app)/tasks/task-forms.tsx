"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { ConfirmDelete, Dialog, Field, FormError, useSubmit } from "@/components/dialog";
import { api } from "@/lib/client";
import { LABELS, TASK_PRIORITIES, TASK_STATUSES, type TaskStatus } from "@/lib/constants";
import type { Task } from "@/lib/queries";

type Option = { id: string; name: string };
export type TaskOptions = { users: Option[]; customers: Option[] };
type Defaults = Partial<Pick<Task, "assigneeId" | "customerId">>;

function TaskDialog({ task, defaults, options, onClose }: { task?: Task; defaults?: Defaults; options: TaskOptions; onClose: () => void }) {
  const router = useRouter();
  const { pending, error, onSubmit } = useSubmit(async (values) => {
    if (task) await api(`/tasks/${task.id}`, "PATCH", values);
    else await api("/tasks", "POST", values);
    onClose();
    router.refresh();
  });
  const fields = error?.fields ?? {};
  const initial = task ?? defaults;
  // A deactivated assignee is missing from the options; keep them selectable so saving does not unassign.
  const people =
    task?.assigneeId && !options.users.some((u) => u.id === task.assigneeId)
      ? [...options.users, { id: task.assigneeId, name: `${task.assigneeName} (inactive)` }]
      : options.users;
  return (
    <Dialog title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" error={fields.title} className="sm:col-span-2">
          <input className="field" name="title" required maxLength={200} defaultValue={task?.title} />
        </Field>
        <Field label="Description" error={fields.description} className="sm:col-span-2">
          <textarea className="field" name="description" rows={3} maxLength={4000} defaultValue={task?.description} />
        </Field>
        <Field label="Status" error={fields.status}>
          <select className="field" name="status" defaultValue={task?.status ?? "todo"}>
            {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
          </select>
        </Field>
        <Field label="Priority" error={fields.priority}>
          <select className="field" name="priority" defaultValue={task?.priority ?? "medium"}>
            {TASK_PRIORITIES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
          </select>
        </Field>
        <Field label="Assignee" error={fields.assigneeId}>
          <select className="field" name="assigneeId" defaultValue={initial?.assigneeId ?? ""}>
            <option value="">Unassigned</option>
            {people.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </Field>
        <Field label="Due date" error={fields.dueDate}>
          <input className="field" name="dueDate" type="date" defaultValue={task?.dueDate ?? ""} />
        </Field>
        <Field label="Customer" error={fields.customerId} className="sm:col-span-2">
          <select className="field" name="customerId" defaultValue={initial?.customerId ?? ""}>
            <option value="">No customer</option>
            {options.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="grid gap-4 sm:col-span-2">
          <FormError error={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : task ? "Save changes" : "Add task"}</button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

export function NewTask({ options, userId, customerId }: { options: TaskOptions; userId: string; customerId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} aria-hidden /> New task</button>
      {open && <TaskDialog options={options} defaults={{ assigneeId: userId, customerId }} onClose={() => setOpen(false)} />}
    </>
  );
}

export function TaskStatusSelect({ id, title, status }: { id: string; title: string; status: TaskStatus }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(status);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <select
        className="field h-9 px-2 sm:text-sm"
        aria-label={`Status of ${title}`}
        value={shown}
        onChange={(e) => {
          const next = e.target.value as TaskStatus;
          startTransition(async () => {
            setShown(next);
            setError(null);
            try {
              await api(`/tasks/${id}`, "PATCH", { status: next });
              startTransition(() => router.refresh());
            } catch (err) {
              setError((err as Error).message);
            }
          });
        }}
      >
        {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
      </select>
      {error && <span role="alert" className="mt-1 block text-xs text-danger">{error}</span>}
    </>
  );
}

export function TaskActions({ task, options }: { task: Task; options: TaskOptions }) {
  const router = useRouter();
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex justify-end">
      <button type="button" className="icon-btn" aria-label={`Edit ${task.title}`} onClick={() => setOpen("edit")}><Pencil size={16} /></button>
      <button type="button" className="icon-btn hover:text-danger" aria-label={`Delete ${task.title}`} onClick={() => setOpen("delete")}><Trash2 size={16} /></button>
      {open === "edit" && <TaskDialog task={task} options={options} onClose={close} />}
      {open === "delete" && (
        <ConfirmDelete
          title="Delete this task?"
          text={`“${task.title}” will be deleted. This cannot be undone.`}
          onClose={close}
          onConfirm={async () => {
            await api(`/tasks/${task.id}`, "DELETE");
            close();
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
