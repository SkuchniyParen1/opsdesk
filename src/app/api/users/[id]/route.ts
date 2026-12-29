import { eq } from "drizzle-orm";
import { getDb, isDemo } from "@/db";
import { users } from "@/db/schema";
import { DEMO_USERS } from "@/db/seed";
import { ApiError, adminRoute, readBody } from "@/lib/api";
import { userUpdate } from "@/lib/validation";

export const PATCH = adminRoute(async ({ req, id, user }) => {
  const values = await readBody(req, userUpdate);
  // Also guarantees that at least one active admin always remains.
  if (id === user.id) throw new ApiError(400, "You cannot change your own role or access");
  if (isDemo() && Object.values<string>(DEMO_USERS).includes(id)) {
    throw new ApiError(403, "The shared demo accounts are locked");
  }
  const db = await getDb();
  const [row] = await db
    .update(users)
    .set(values)
    .where(eq(users.id, id))
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active });
  if (!row) throw new ApiError(404, "User not found");
  return row;
});
