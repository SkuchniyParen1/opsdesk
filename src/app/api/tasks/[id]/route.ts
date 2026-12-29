import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { ApiError, readBody, userRoute } from "@/lib/api";
import type { SessionUser } from "@/lib/auth";
import { canEditTask } from "@/lib/permissions";
import { getTask } from "@/lib/queries";
import { taskUpdate } from "@/lib/validation";

async function load(id: string) {
  const task = await getTask(id);
  if (!task) throw new ApiError(404, "Task not found");
  return task;
}

async function loadEditable(id: string, user: SessionUser) {
  const task = await load(id);
  if (!canEditTask(user, task)) throw new ApiError(403, "You can only change tasks you created or are assigned to");
  return task;
}

export const GET = userRoute(async ({ id }) => load(id));

export const PATCH = userRoute(async ({ req, id, user }) => {
  const values = await readBody(req, taskUpdate);
  const task = await loadEditable(id, user);
  const completedAt =
    values.status === undefined || values.status === task.status
      ? task.completedAt
      : values.status === "done"
        ? new Date()
        : null;
  const db = await getDb();
  await db.update(tasks).set({ ...values, completedAt, updatedAt: new Date() }).where(eq(tasks.id, id));
  return load(id);
});

export const DELETE = userRoute(async ({ id, user }) => {
  await loadEditable(id, user);
  const db = await getDb();
  await db.delete(tasks).where(eq(tasks.id, id));
});
