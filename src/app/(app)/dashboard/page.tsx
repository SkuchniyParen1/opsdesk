import type { Metadata } from "next";
import Link from "next/link";
import { CustomersChart, TasksChart } from "@/components/charts";
import { Empty, PageHeader } from "@/components/ui";
import { LABELS } from "@/lib/constants";
import { formatDay, formatMoney } from "@/lib/format";
import { getAnalytics, today } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireUser();
  const { totals, tasksByStatus, customersByMonth, tasksByWeek, upcoming } = await getAnalytics();
  const now = today();

  const tiles = [
    { label: "Customers", value: totals.customers, note: `${totals.newCustomers} new in 30 days`, href: "/customers" },
    { label: "Active accounts", value: totals.active, note: `${formatMoney(totals.activeValue)} per month`, href: "/customers?status=active" },
    { label: "Open tasks", value: totals.openTasks, note: `${totals.overdue} overdue`, href: totals.overdue ? "/tasks?overdue=1" : "/tasks", alert: totals.overdue > 0 },
    { label: "Completed tasks", value: totals.completedTasks, note: `${totals.completedLast30} in 30 days`, href: "/tasks?status=done" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="card grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="-mt-px -ml-px border-t border-l border-line p-4 hover:bg-paper sm:p-5">
            <p className="text-sm text-muted">{t.label}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{t.value}</p>
            <p className={`mt-1 text-sm ${t.alert ? "font-medium text-danger" : "text-muted"}`}>{t.note}</p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <TasksChart data={tasksByWeek} />
        <CustomersChart data={customersByMonth} />

        <section className="card p-5">
          <h2 className="font-medium">Tasks by status</h2>
          <ul className="mt-5 grid gap-5">
            {tasksByStatus.map((s) => {
              const share = totals.tasks ? Math.round((s.count / totals.tasks) * 100) : 0;
              return (
                <li key={s.status}>
                  <Link href={`/tasks?status=${s.status}`} className="group block text-sm">
                    <span className="flex justify-between">
                      <span className="group-hover:underline">{LABELS[s.status]}</span>
                      <span className="tabular-nums">{s.count} <span className="text-muted">({share}%)</span></span>
                    </span>
                    <span className="mt-2 block h-2 rounded-r bg-paper" aria-hidden>
                      <span className="block h-full rounded-r bg-[var(--series-1)]" style={{ width: `${share}%` }} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Due next</h2>
            <Link href="/tasks" className="text-sm text-accent hover:underline">All tasks</Link>
          </div>
          {upcoming.length === 0 ? (
            <Empty title="Nothing is due" text="Open tasks with a due date appear here." />
          ) : (
            <ul className="mt-2 divide-y divide-line text-sm">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate">{t.title}</p>
                    <p className="truncate text-muted">{t.customerCompany ?? "No customer"}</p>
                  </div>
                  <span className={`shrink-0 ${t.dueDate! < now ? "font-medium text-danger" : "text-muted"}`}>
                    {t.dueDate! < now ? "Overdue, " : ""}{formatDay(t.dueDate!)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
