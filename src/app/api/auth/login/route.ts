import bcrypt from "bcryptjs";
import { and, eq, gte, lt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { loginAttempts, users } from "@/db/schema";
import { ApiError, publicRoute, readBody } from "@/lib/api";
import { SESSION_COOKIE, cookieOptions, createToken } from "@/lib/auth";
import { login } from "@/lib/validation";

const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60_000;
// Compared when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("unused", 10);

export const POST = publicRoute(async ({ req }) => {
  const { email, password } = await readBody(req, login);
  const db = await getDb();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${ip}|${email}`;
  const since = new Date(Date.now() - WINDOW_MS);

  const failures = await db.$count(loginAttempts, and(eq(loginAttempts.key, key), gte(loginAttempts.createdAt, since)));
  if (failures >= MAX_FAILURES) throw new ApiError(429, "Too many attempts. Try again in 15 minutes.");

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid || !user.active) {
    await db.insert(loginAttempts).values({ key });
    await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, since));
    throw new ApiError(401, "Wrong email or password");
  }

  await db.delete(loginAttempts).where(eq(loginAttempts.key, key));
  const res = NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  res.cookies.set(SESSION_COOKIE, await createToken(user.id), cookieOptions());
  return res;
});
