import { userRoute } from "@/lib/api";
import { getAnalytics } from "@/lib/queries";

export const GET = userRoute(async () => getAnalytics());
