import { NextResponse } from "next/server";
import { z } from "zod";
import { isDemo } from "@/db";
import { DEMO_USERS } from "@/db/seed";
import { ApiError, publicRoute, readBody } from "@/lib/api";
import { SESSION_COOKIE, cookieOptions, createToken } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

/** Passwordless sign-in for the public demo. Does not exist unless DEMO_MODE=1. */
export const POST = publicRoute(async ({ req }) => {
  if (!isDemo()) throw new ApiError(404, "Not found");
  const { role } = await readBody(req, z.object({ role: z.enum(ROLES) }));
  const res = NextResponse.json({ role });
  res.cookies.set(SESSION_COOKIE, await createToken(DEMO_USERS[role]), cookieOptions());
  return res;
});
