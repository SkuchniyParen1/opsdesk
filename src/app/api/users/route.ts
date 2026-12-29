import bcrypt from "bcryptjs";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { adminRoute, created, readBody } from "@/lib/api";
import { listUsers } from "@/lib/queries";
import { userCreate } from "@/lib/validation";

export const GET = adminRoute(async () => ({ data: await listUsers() }));

export const POST = adminRoute(async ({ req }) => {
  const { password, ...values } = await readBody(req, userCreate);
  const db = await getDb();
  const [row] = await db
    .insert(users)
    .values({ ...values, passwordHash: await bcrypt.hash(password, 10) })
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active });
  return created(row);
});
