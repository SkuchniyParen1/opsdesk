import { getDb, isDemo } from "@/db";
import { seedDemo } from "@/db/seed";
import { ApiError, adminRoute } from "@/lib/api";

export const POST = adminRoute(async () => {
  if (!isDemo()) throw new ApiError(404, "Not found");
  await seedDemo(await getDb());
});
