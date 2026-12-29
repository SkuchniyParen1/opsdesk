import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, userFromToken } from "./auth";

export const getCurrentUser = cache(async () => userFromToken((await cookies()).get(SESSION_COOKIE)?.value));

/** Call at the top of every protected page: layouts do not re-run on client navigation. */
export async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/login");
}

export async function requireAdmin() {
  const user = await requireUser();
  return user.role === "admin" ? user : redirect("/dashboard");
}
