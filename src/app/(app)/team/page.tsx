import type { Metadata } from "next";
import { NewUser, UserAccess } from "./user-forms";
import { PageHeader } from "@/components/ui";
import { isDemo } from "@/db";
import { DEMO_USERS } from "@/db/seed";
import { LABELS } from "@/lib/constants";
import { listUsers } from "@/lib/queries";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireAdmin();
  const users = await listUsers();
  const locked = (id: string) => id === me.id || (isDemo() && Object.values<string>(DEMO_USERS).includes(id));
  return (
    <>
      <PageHeader title="Team"><NewUser /></PageHeader>
      <p className="mb-4 max-w-prose text-sm text-muted">
        Admins manage the team and can change or delete everything. Members work with customers and with tasks they created or are assigned to.
      </p>
      <ul className="card divide-y divide-line">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{u.name}{u.id === me.id && <span className="font-normal text-muted"> (you)</span>}</p>
              <p className="truncate text-muted">{u.email}</p>
            </div>
            {locked(u.id) ? <span className="text-muted">{LABELS[u.role]}</span> : <UserAccess user={u} />}
          </li>
        ))}
      </ul>
    </>
  );
}
