import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewTask, TaskActions, TaskStatusSelect } from "./task-forms";
import { Filters } from "@/components/filters";
import { Empty, PageHeader, Pagination, Priority, SortHeader, StatusBadge } from "@/components/ui";
import { LABELS, TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";
import { formatDate, formatDay } from "@/lib/format";
import { canEditTask } from "@/lib/permissions";
import { listOptions, listTasks, today } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { flat, hrefWith } from "@/lib/url";
import { taskList } from "@/lib/validation";

export const metadata: Metadata = { title: "Tasks" };
const PATH = "/tasks";

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const params = await searchParams;
  const query = taskList.parse(flat(params));
  const [{ data, total, page, pageSize }, options] = await Promise.all([listTasks(query), listOptions()]);
  if (!data.length && total) redirect(hrefWith(PATH, params, { page: String(Math.ceil(total / pageSize)) }));
  const sort = { sort: query.sort, order: query.order, path: PATH, params };
  const now = today();
  const toOptions = (rows: { id: string; name: string }[]) => rows.map((r) => ({ value: r.id, label: r.name }));

  return (
    <>
      <PageHeader title="Tasks"><NewTask options={options} userId={user.id} customerId={query.customerId} /></PageHeader>
      <Filters
        placeholder="Search tasks"
        selects={[
          { name: "status", label: "All statuses", options: TASK_STATUSES.map((s) => ({ value: s, label: LABELS[s] })) },
          { name: "priority", label: "Any priority", options: TASK_PRIORITIES.map((s) => ({ value: s, label: LABELS[s] })) },
          { name: "assigneeId", label: "Anyone", options: toOptions(options.users) },
          { name: "customerId", label: "All customers", options: toOptions(options.customers) },
          { name: "overdue", label: "Any due date", options: [{ value: "1", label: "Overdue" }] },
        ]}
      />
      <div className="card overflow-hidden">
        {data.length === 0 ? (
          <Empty title="No tasks found" text="Change the filters or add a new task." />
        ) : (
          <>
            <table className="w-full table-fixed text-sm">
              <thead className="border-b border-line">
                <tr>
                  <SortHeader label="Task" field="title" {...sort} />
                  <th className="th w-34 px-2 sm:w-40 sm:px-4">Status</th>
                  <th className="th hidden w-24 lg:table-cell">Priority</th>
                  <th className="th hidden w-36 lg:table-cell">Assignee</th>
                  <SortHeader label="Due" field="dueDate" className="hidden w-32 sm:table-cell" {...sort} />
                  <th className="th w-20 sm:w-24"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((t) => {
                  const editable = canEditTask(user, t);
                  const late = t.status !== "done" && t.dueDate !== null && t.dueDate < now;
                  return (
                    <tr key={t.id} className="hover:bg-paper/60">
                      <td className="td">
                        <span className="line-clamp-2 font-medium sm:line-clamp-1" title={t.title}>{t.title}</span>
                        <span className="block truncate text-muted">{t.customerCompany ?? "No customer"}</span>
                        {t.dueDate && <span className={`block whitespace-nowrap sm:hidden ${late ? "text-danger" : "text-muted"}`}>{late ? "Overdue" : "Due"} {formatDay(t.dueDate)}</span>}
                      </td>
                      <td className="td px-2 sm:px-4">
                        {editable ? <TaskStatusSelect id={t.id} title={t.title} status={t.status} /> : <StatusBadge status={t.status} />}
                      </td>
                      <td className="td hidden lg:table-cell"><Priority value={t.priority} /></td>
                      <td className="td hidden truncate lg:table-cell">{t.assigneeName ?? <span className="text-muted">Unassigned</span>}</td>
                      <td className="td hidden sm:table-cell">
                        {t.dueDate ? <span className={late ? "font-medium text-danger" : ""}>{formatDate(t.dueDate)}</span> : <span className="text-muted">–</span>}
                        {late && <span className="block text-xs text-danger">Overdue</span>}
                      </td>
                      <td className="td px-1 sm:px-2">{editable && <TaskActions task={t} options={options} />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination total={total} page={page} pageSize={pageSize} path={PATH} params={params} />
          </>
        )}
      </div>
    </>
  );
}
