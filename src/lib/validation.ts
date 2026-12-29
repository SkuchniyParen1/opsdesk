import { z } from "zod";
import { CUSTOMER_STATUSES, PAGE_SIZE, ROLES, TASK_PRIORITIES, TASK_STATUSES } from "./constants";

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, "Required");
const optionalId = z.union([z.uuid(), z.literal("").transform(() => null), z.null()]);
const optionalDate = z.union([z.iso.date(), z.literal("").transform(() => null), z.null()]);
const notEmpty = [(v: object) => Object.keys(v).length > 0, "Nothing to update"] as const;
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

// Base shapes have no defaults: with defaults, a partial update would silently reset omitted fields.
const customerFields = z.object({
  name: required(120),
  company: required(160),
  email,
  phone: text(40),
  status: z.enum(CUSTOMER_STATUSES),
  monthlyValue: z.coerce.number().int("Whole numbers only").min(0).max(10_000_000),
  notes: text(4000),
});
export const customerCreate = customerFields.partial({ phone: true, status: true, monthlyValue: true, notes: true });
export const customerUpdate = customerFields.partial().refine(...notEmpty);

const taskFields = z.object({
  title: required(200),
  description: text(4000),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  dueDate: optionalDate,
  customerId: optionalId,
  assigneeId: optionalId,
});
export const taskCreate = taskFields.partial().required({ title: true });
export const taskUpdate = taskFields.partial().refine(...notEmpty);

export const login = z.object({ email, password: z.string().min(1, "Required").max(72) });
export const userCreate = z.object({
  name: required(120),
  email,
  password: z.string().min(10, "At least 10 characters").max(72),
  role: z.enum(ROLES),
});
export const userUpdate = z
  .object({ role: z.enum(ROLES), active: z.boolean() })
  .partial()
  .refine(...notEmpty);

// List params come from URLs people can edit, so bad values fall back instead of failing.
const page = {
  q: z.string().trim().max(200).catch(""),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(PAGE_SIZE),
};
export const customerList = z.object({
  ...page,
  status: z.enum(CUSTOMER_STATUSES).optional().catch(undefined),
  sort: z.enum(["name", "company", "monthlyValue", "createdAt"]).catch("createdAt"),
  order: z.enum(["asc", "desc"]).catch("desc"),
});
export const taskList = z.object({
  ...page,
  status: z.enum(TASK_STATUSES).optional().catch(undefined),
  priority: z.enum(TASK_PRIORITIES).optional().catch(undefined),
  assigneeId: z.uuid().optional().catch(undefined),
  customerId: z.uuid().optional().catch(undefined),
  overdue: z.literal("1").optional().catch(undefined),
  sort: z.enum(["title", "dueDate", "createdAt"]).catch("dueDate"),
  order: z.enum(["asc", "desc"]).catch("asc"),
});
export type CustomerListParams = z.output<typeof customerList>;
export type TaskListParams = z.output<typeof taskList>;
