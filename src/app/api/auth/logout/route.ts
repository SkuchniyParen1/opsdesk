import { NextResponse } from "next/server";
import { publicRoute } from "@/lib/api";
import { SESSION_COOKIE, cookieOptions } from "@/lib/auth";

export const POST = publicRoute(async () => {
  const res = new NextResponse(null, { status: 204 });
  res.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return res;
});
