import { userRoute } from "@/lib/api";

export const GET = userRoute(async ({ user }) => user);
