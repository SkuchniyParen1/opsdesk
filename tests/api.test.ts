import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as analytics from "@/app/api/analytics/route";
import * as demo from "@/app/api/auth/demo/route";
import * as login from "@/app/api/auth/login/route";
import * as logout from "@/app/api/auth/logout/route";
import * as me from "@/app/api/auth/me/route";
import * as customer from "@/app/api/customers/[id]/route";
import * as customers from "@/app/api/customers/route";
import * as reset from "@/app/api/demo/reset/route";
import * as task from "@/app/api/tasks/[id]/route";
import * as tasks from "@/app/api/tasks/route";
import * as userById from "@/app/api/users/[id]/route";
import * as users from "@/app/api/users/route";
import { getDb } from "@/db";
import { customers as customerTable, users as userTable } from "@/db/schema";
import { DEMO_USERS, seedDemo } from "@/db/seed";
import { createToken } from "@/lib/auth";
import { today } from "@/lib/queries";

process.env.PGLITE_DIR = "memory://";
process.env.DATABASE_URL = "";
process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-1234";
process.env.DEMO_MODE = "1";

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Options = { as?: string; body?: unknown; id?: string; query?: string; headers?: Record<string, string>; method?: string };

const { admin, member } = DEMO_USERS;
const MISSING = "00000000-0000-4000-8000-0000000000ff";
let tokens: Record<string, string> = {};

async function call(handler: Handler, { as, body, id, query = "", headers = {}, method }: Options = {}) {
  const req = new NextRequest(`http://localhost/api/x${query}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: { host: "localhost", ...(as ? { cookie: `session=${tokens[as] ?? as}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const res = await handler(req, { params: Promise.resolve((id ? { id } : {}) as Record<string, string>) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null, cookie: res.headers.get("set-cookie") };
}

beforeAll(async () => {
  tokens = { [admin]: await createToken(admin), [member]: await createToken(member) };
});
beforeEach(async () => {
  process.env.DEMO_MODE = "1";
  await seedDemo(await getDb());
});

const newCustomer = { name: "Ann Test", company: "100% Test_Co", email: "Ann@Example.com" };

describe("authentication", () => {
  it("rejects missing, forged and unknown-user sessions", async () => {
    for (const as of [undefined, "garbage", await createToken(MISSING)]) {
      for (const h of [me.GET, customers.GET, tasks.GET, users.GET, analytics.GET]) expect((await call(h, { as })).status).toBe(401);
    }
  });

  it("signs in with a password, case-insensitive email, http-only cookie", async () => {
    const db = await getDb();
    await db.insert(userTable).values({ name: "P", email: "p@example.com", passwordHash: await bcrypt.hash("correct horse", 4) });
    const ok = await call(login.POST, { body: { email: "P@example.com", password: "correct horse" } });
    expect(ok.status).toBe(200);
    expect(ok.cookie).toMatch(/HttpOnly/i);
    expect(ok.json).not.toHaveProperty("passwordHash");
    const token = ok.cookie!.match(/session=([^;]+)/)![1];
    expect((await call(me.GET, { as: token })).json.email).toBe("p@example.com");
  });

  it("limits repeated failures", async () => {
    const body = { email: "admin@example.com", password: "nope" };
    for (let i = 0; i < 8; i++) expect((await call(login.POST, { body })).status).toBe(401);
    expect((await call(login.POST, { body })).status).toBe(429);
    expect((await call(login.POST, { body: { ...body, email: "other@example.com" } })).status).toBe(401);
  });

  it("offers demo login and reset only in demo mode", async () => {
    expect((await call(demo.POST, { body: { role: "member" } })).cookie).toContain("session=");
    process.env.DEMO_MODE = "0";
    expect((await call(demo.POST, { body: { role: "admin" } })).status).toBe(404);
    expect((await call(reset.POST, { as: admin, body: {} })).status).toBe(404);
  });

  it("clears the cookie on logout", async () => {
    expect((await call(logout.POST, { body: {} })).cookie).toMatch(/Max-Age=0/i);
  });

  it("blocks cross-origin writes", async () => {
    const res = await call(customers.POST, { as: admin, body: newCustomer, headers: { origin: "https://evil.example" } });
    expect(res.status).toBe(403);
    expect((await call(customers.POST, { as: admin, body: newCustomer, headers: { origin: "http://localhost" } })).status).toBe(201);
  });
});

describe("customers", () => {
  it("creates, reads, partially updates and deletes", async () => {
    const { status, json } = await call(customers.POST, { as: member, body: { ...newCustomer, status: "active", monthlyValue: "250" } });
    expect(status).toBe(201);
    expect(json).toMatchObject({ email: "ann@example.com", monthlyValue: 250 });
    const patched = await call(customer.PATCH, { as: member, id: json.id, method: "PATCH", body: { phone: "123" } });
    expect(patched.json).toMatchObject({ phone: "123", status: "active", monthlyValue: 250 });
    expect((await call(customer.DELETE, { as: member, id: json.id, method: "DELETE" })).status).toBe(403);
    expect((await call(customer.DELETE, { as: admin, id: json.id, method: "DELETE" })).status).toBe(204);
    expect((await call(customer.GET, { as: admin, id: json.id })).status).toBe(404);
  });

  it("validates input", async () => {
    const bad = await call(customers.POST, { as: admin, body: { name: " ", company: "x", email: "no", monthlyValue: -1 } });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.json.fields).sort()).toEqual(["email", "monthlyValue", "name"]);
    expect((await call(customers.POST, { as: admin, body: "{oops" })).status).toBe(400);
    expect((await call(customer.GET, { as: admin, id: "not-a-uuid" })).status).toBe(404);
  });

  it("searches literally, filters, sorts and paginates", async () => {
    await call(customers.POST, { as: admin, body: newCustomer });
    const search = async (q: string) => (await call(customers.GET, { as: admin, query: `?q=${encodeURIComponent(q)}` })).json.total;
    expect(await search("100% test_co")).toBe(1);
    expect(await search("%")).toBe(1);
    const active = (await call(customers.GET, { as: admin, query: "?status=active&pageSize=100&sort=company&order=asc" })).json;
    expect(active.data.length).toBe(active.total);
    expect(active.data.every((c: { status: string }) => c.status === "active")).toBe(true);
    const ids = new Set<string>();
    for (let p = 1; p <= 4; p++) {
      const page = (await call(customers.GET, { as: admin, query: `?page=${p}` })).json;
      page.data.forEach((c: { id: string }) => ids.add(c.id));
    }
    expect(ids.size).toBe(37);
    expect((await call(customers.GET, { as: admin, query: "?page=-5&sort=password_hash&status=x" })).status).toBe(200);
  });
});

describe("tasks", () => {
  it("tracks completion time through status changes", async () => {
    const { json } = await call(tasks.POST, { as: member, body: { title: "T", dueDate: "", assigneeId: "" } });
    expect(json).toMatchObject({ status: "todo", dueDate: null, assigneeId: null, completedAt: null, createdById: member });
    const patch = async (body: object) => (await call(task.PATCH, { as: member, id: json.id, method: "PATCH", body })).json;
    const done = await patch({ status: "done" });
    expect(done.completedAt).toBeTruthy();
    expect((await patch({ title: "T2" })).completedAt).toBe(done.completedAt);
    expect((await patch({ status: "todo" })).completedAt).toBeNull();
  });

  it("lets members change only their own tasks", async () => {
    const { json } = await call(tasks.POST, { as: admin, body: { title: "Admin task", assigneeId: admin } });
    const args = { as: member, id: json.id };
    expect((await call(task.PATCH, { ...args, method: "PATCH", body: { status: "done" } })).status).toBe(403);
    expect((await call(task.DELETE, { ...args, method: "DELETE" })).status).toBe(403);
    await call(task.PATCH, { as: admin, id: json.id, method: "PATCH", body: { assigneeId: member } });
    expect((await call(task.PATCH, { ...args, method: "PATCH", body: { status: "done" } })).status).toBe(200);
    expect((await call(task.DELETE, { ...args, method: "DELETE" })).status).toBe(204);
  });

  it("rejects unknown links and impossible dates", async () => {
    expect((await call(tasks.POST, { as: admin, body: { title: "x", customerId: MISSING } })).status).toBe(400);
    expect((await call(tasks.POST, { as: admin, body: { title: "x", dueDate: "2026-02-31" } })).status).toBe(400);
  });

  it("keeps tasks when their customer is deleted", async () => {
    const c = (await call(customers.POST, { as: admin, body: newCustomer })).json;
    const t = (await call(tasks.POST, { as: admin, body: { title: "Linked", customerId: c.id } })).json;
    expect(t.customerCompany).toBe(newCustomer.company);
    await call(customer.DELETE, { as: admin, id: c.id, method: "DELETE" });
    expect((await call(task.GET, { as: admin, id: t.id })).json.customerId).toBeNull();
  });

  it("filters overdue tasks: due today is not overdue, done is not overdue", async () => {
    const before = (await call(tasks.GET, { as: admin, query: "?overdue=1" })).json.total;
    await call(tasks.POST, { as: admin, body: { title: "today", dueDate: today() } });
    await call(tasks.POST, { as: admin, body: { title: "done", dueDate: "2020-01-01", status: "done" } });
    await call(tasks.POST, { as: admin, body: { title: "late", dueDate: "2020-01-01" } });
    expect((await call(tasks.GET, { as: admin, query: "?overdue=1" })).json.total).toBe(before + 1);
  });
});

describe("team", () => {
  const person = { name: "New", email: "new@example.com", password: "long-enough-1", role: "member" };

  it("is admin only and never returns password hashes", async () => {
    expect((await call(users.GET, { as: member })).status).toBe(403);
    expect((await call(users.POST, { as: member, body: { ...person, role: "admin" } })).status).toBe(403);
    expect(JSON.stringify((await call(users.GET, { as: admin })).json)).not.toMatch(/hash/i);
  });

  it("rejects duplicate emails", async () => {
    expect((await call(users.POST, { as: admin, body: person })).status).toBe(201);
    expect((await call(users.POST, { as: admin, body: person })).status).toBe(409);
  });

  it("applies deactivation to existing sessions at once", async () => {
    const { json } = await call(users.POST, { as: admin, body: person });
    const as = await createToken(json.id);
    expect((await call(me.GET, { as })).status).toBe(200);
    await call(userById.PATCH, { as: admin, id: json.id, method: "PATCH", body: { active: false } });
    expect((await call(me.GET, { as })).status).toBe(401);
    expect((await call(login.POST, { body: { email: person.email, password: person.password } })).status).toBe(401);
  });

  it("protects own account and demo accounts", async () => {
    const patch = { as: admin, method: "PATCH", body: { role: "member" } };
    expect((await call(userById.PATCH, { ...patch, id: admin })).status).toBe(400);
    expect((await call(userById.PATCH, { ...patch, id: member })).status).toBe(403);
  });
});

describe("analytics", () => {
  it("matches the underlying data", async () => {
    const a = (await call(analytics.GET, { as: member })).json;
    const all = await (await getDb()).select().from(customerTable);
    const active = all.filter((c) => c.status === "active");
    expect(a.totals).toMatchObject({
      customers: 36,
      tasks: 56,
      active: active.length,
      activeValue: active.reduce((n, c) => n + c.monthlyValue, 0),
    });
    expect(a.totals.openTasks + a.totals.completedTasks).toBe(56);
    expect(a.totals.overdue).toBe((await call(tasks.GET, { as: member, query: "?overdue=1" })).json.total);
    expect(a.customersByMonth).toHaveLength(6);
    expect(a.tasksByWeek).toHaveLength(8);
    expect(a.tasksByWeek.reduce((n: number, w: { created: number }) => n + w.created, 0)).toBeGreaterThan(40);
  });

  it("handles an empty database", async () => {
    const db = await getDb();
    await db.delete(customerTable);
    const a = (await call(analytics.GET, { as: admin })).json;
    expect(a.totals).toMatchObject({ customers: 0, activeValue: 0 });
  });
});
