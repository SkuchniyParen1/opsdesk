import { and, asc, desc, eq, gte, ilike, isNotNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { customers, tasks, users } from "@/db/schema";
import { TASK_STATUSES } from "./constants";
import type { CustomerListParams, TaskListParams } from "./validation";

const DAY = 86_400_000;
const contains = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const count = sql<number>`count(*)::int`;

/** Due dates are calendar days; "today" is the UTC day everywhere in the app. */
export const today = () => isoDay(new Date());

export async function listCustomers(p: CustomerListParams) {
  const db = await getDb();
  const where = and(
    p.status && eq(customers.status, p.status),
    p.q
      ? or(ilike(customers.name, contains(p.q)), ilike(customers.company, contains(p.q)), ilike(customers.email, contains(p.q)))
      : undefined,
  );
  const direction = p.order === "asc" ? asc : desc;
  const [data, total] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(where)
      .orderBy(direction(customers[p.sort]), asc(customers.id))
      .limit(p.pageSize)
      .offset((p.page - 1) * p.pageSize),
    db.$count(customers, where),
  ]);
  return { data, total, page: p.page, pageSize: p.pageSize };
}

const taskColumns = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  dueDate: tasks.dueDate,
  customerId: tasks.customerId,
  customerCompany: customers.company,
  assigneeId: tasks.assigneeId,
  assigneeName: users.name,
  createdById: tasks.createdById,
  completedAt: tasks.completedAt,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

async function selectTasks(where: SQL | undefined, orderBy: SQL[], limit: number, offset = 0) {
  const db = await getDb();
  return db
    .select(taskColumns)
    .from(tasks)
    .leftJoin(customers, eq(tasks.customerId, customers.id))
    .leftJoin(users, eq(tasks.assigneeId, users.id))
    .where(where)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export const isOverdue = () => and(ne(tasks.status, "done"), lt(tasks.dueDate, today()));

export async function listTasks(p: TaskListParams) {
  const db = await getDb();
  const where = and(
    p.status && eq(tasks.status, p.status),
    p.priority && eq(tasks.priority, p.priority),
    p.assigneeId ? eq(tasks.assigneeId, p.assigneeId) : undefined,
    p.customerId ? eq(tasks.customerId, p.customerId) : undefined,
    p.overdue ? isOverdue() : undefined,
    p.q ? or(ilike(tasks.title, contains(p.q)), ilike(tasks.description, contains(p.q))) : undefined,
  );
  const column = tasks[p.sort];
  // By due date, open work comes first: finished tasks would otherwise fill the top of the list.
  const doneLast = p.sort === "dueDate" ? [sql`(${tasks.status} = 'done')`] : [];
  const order = p.order === "asc" ? sql`${column} asc nulls last` : sql`${column} desc nulls last`;
  const [data, total] = await Promise.all([
    selectTasks(where, [...doneLast, order, asc(tasks.id)], p.pageSize, (p.page - 1) * p.pageSize),
    db.$count(tasks, where),
  ]);
  return { data, total, page: p.page, pageSize: p.pageSize };
}

export type Customer = Awaited<ReturnType<typeof listCustomers>>["data"][number];
export type Task = Awaited<ReturnType<typeof listTasks>>["data"][number];

export async function getTask(id: string) {
  return (await selectTasks(eq(tasks.id, id), [asc(tasks.id)], 1))[0];
}

export async function listUsers() {
  const db = await getDb();
  return db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active, createdAt: users.createdAt })
    .from(users)
    .orderBy(asc(users.name));
}

/** Lightweight lists for dropdowns. */
export async function listOptions() {
  const db = await getDb();
  const [people, companies] = await Promise.all([
    db.select({ id: users.id, name: users.name }).from(users).where(eq(users.active, true)).orderBy(asc(users.name)),
    db.select({ id: customers.id, name: customers.company }).from(customers).orderBy(asc(customers.company)),
  ]);
  return { users: people, customers: companies };
}

const MONTHS = 6;
const WEEKS = 8;

export async function getAnalytics() {
  const db = await getDb();
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * DAY);
  const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS + 1, 1));
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const monday = midnight - ((now.getUTCDay() + 6) % 7) * DAY;
  const firstWeek = new Date(monday - (WEEKS - 1) * 7 * DAY);

  const month = sql<string>`to_char(${customers.createdAt} at time zone 'UTC', 'YYYY-MM')`;
  const week = (col: typeof tasks.createdAt | typeof tasks.completedAt) =>
    sql<string>`to_char(date_trunc('week', ${col} at time zone 'UTC'), 'YYYY-MM-DD')`;

  const [[totals], byMonth, byStatus, createdByWeek, doneByWeek, overdue, completedLast30, upcoming] = await Promise.all([
    db
      .select({
        customers: count,
        active: sql<number>`(count(*) filter (where ${customers.status} = 'active'))::int`,
        activeValue: sql<number>`coalesce(sum(${customers.monthlyValue}) filter (where ${customers.status} = 'active'), 0)::float8`,
        newCustomers: sql<number>`(count(*) filter (where ${customers.createdAt} >= ${monthAgo.toISOString()}::timestamptz))::int`,
      })
      .from(customers),
    db.select({ key: month, count }).from(customers).where(gte(customers.createdAt, firstMonth)).groupBy(month),
    db.select({ status: tasks.status, count }).from(tasks).groupBy(tasks.status),
    db.select({ key: week(tasks.createdAt), count }).from(tasks).where(gte(tasks.createdAt, firstWeek)).groupBy(week(tasks.createdAt)),
    db.select({ key: week(tasks.completedAt), count }).from(tasks).where(gte(tasks.completedAt, firstWeek)).groupBy(week(tasks.completedAt)),
    db.$count(tasks, isOverdue()),
    db.$count(tasks, gte(tasks.completedAt, monthAgo)),
    selectTasks(and(ne(tasks.status, "done"), isNotNull(tasks.dueDate)), [asc(tasks.dueDate), asc(tasks.id)], 6),
  ]);

  const at = (rows: { key: string; count: number }[], key: string) => rows.find((r) => r.key === key)?.count ?? 0;
  const tasksByStatus = TASK_STATUSES.map((status) => ({ status, count: byStatus.find((r) => r.status === status)?.count ?? 0 }));
  const totalTasks = tasksByStatus.reduce((n, r) => n + r.count, 0);
  const done = tasksByStatus.find((r) => r.status === "done")!.count;

  return {
    totals: { ...totals, tasks: totalTasks, openTasks: totalTasks - done, completedTasks: done, completedLast30, overdue },
    tasksByStatus,
    customersByMonth: Array.from({ length: MONTHS }, (_, i) => {
      const key = isoDay(new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + i, 1))).slice(0, 7);
      return { month: key, count: at(byMonth, key) };
    }),
    tasksByWeek: Array.from({ length: WEEKS }, (_, i) => {
      const key = isoDay(new Date(firstWeek.getTime() + i * 7 * DAY));
      return { week: key, created: at(createdByWeek, key), completed: at(doneByWeek, key) };
    }),
    upcoming,
  };
}
