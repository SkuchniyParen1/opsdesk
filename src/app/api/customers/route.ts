import { getDb } from "@/db";
import { customers } from "@/db/schema";
import { created, readBody, userRoute } from "@/lib/api";
import { listCustomers } from "@/lib/queries";
import { customerCreate, customerList } from "@/lib/validation";

export const GET = userRoute(async ({ req }) =>
  listCustomers(customerList.parse(Object.fromEntries(req.nextUrl.searchParams))),
);

export const POST = userRoute(async ({ req }) => {
  const values = await readBody(req, customerCreate);
  const db = await getDb();
  const [row] = await db.insert(customers).values(values).returning();
  return created(row);
});
