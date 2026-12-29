import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { created, readBody, userRoute } from "@/lib/api";
import { getTask, listTasks } from "@/lib/queries";
import { taskCreate, taskList } from "@/lib/validation";

export const GET = userRoute(async ({ req }) => listTasks(taskList.parse(Object.fromEntries(req.nextUrl.searchParams))));

export const POST = userRoute(async ({ req, user }) => {
  const values = await readBody(req, taskCreate);
  const db = await getDb();
  const [row] = await db
    .insert(tasks)
    .values({ ...values, createdById: user.id, completedAt: values.status === "done" ? new Date() : null })
    .returning({ id: tasks.id });
  return created(await getTask(row.id));
});
