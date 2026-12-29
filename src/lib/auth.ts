import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 7;

export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DAYS * 86_400,
});

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be set to at least 32 characters");
  return new TextEncoder().encode(value);
}

export function createToken(userId: string) {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

/** The token only proves identity. Role and active flag come from the DB, so changes apply immediately. */
export async function userFromToken(token: string | undefined) {
  if (!token) return null;
  const key = secret();
  let id: string | undefined;
  try {
    id = (await jwtVerify(token, key, { algorithms: ["HS256"] })).payload.sub;
  } catch {
    return null;
  }
  if (!id) return null;
  const db = await getDb();
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active })
    .from(users)
    .where(eq(users.id, id));
  return user?.active ? user : null;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof userFromToken>>>;
