import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customers } from "@/db/schema";
import { ApiError, adminRoute, readBody, userRoute } from "@/lib/api";
import { customerUpdate } from "@/lib/validation";

const found = <T,>(row: T | undefined): T => {
  if (!row) throw new ApiError(404, "Customer not found");
  return row;
};

export const GET = userRoute(async ({ id }) => {
  const db = await getDb();
  const [row] = await db.select().from(customers).where(eq(customers.id, id));
  return found(row);
});

export const PATCH = userRoute(async ({ req, id }) => {
  const values = await readBody(req, customerUpdate);
  const db = await getDb();
  const [row] = await db
    .update(customers)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(customers.id, id))
    .returning();
  return found(row);
});

export const DELETE = adminRoute(async ({ id }) => {
  const db = await getDb();
  const [row] = await db.delete(customers).where(eq(customers.id, id)).returning({ id: customers.id });
  found(row);
});
