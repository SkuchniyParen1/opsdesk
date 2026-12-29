import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, userFromToken, type SessionUser } from "./auth";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Context = { params: Promise<Record<string, string>> };
type Handler<U> = (args: { req: NextRequest; user: U; id: string }) => Promise<unknown>;

function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  if (!URL.canParse(origin) || new URL(origin).host !== host) throw new ApiError(403, "Cross-origin request blocked");
}

function toResponse(error: unknown) {
  if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof z.ZodError) {
    const fields = Object.fromEntries(error.issues.map((i) => [i.path.join(".") || "body", i.message]));
    return NextResponse.json({ error: "Validation failed", fields }, { status: 400 });
  }
  const code = (error as { code?: string })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;
  if (code === "23505") return NextResponse.json({ error: "A record with this value already exists" }, { status: 409 });
  if (code === "23503") return NextResponse.json({ error: "Linked record does not exist" }, { status: 400 });
  console.error(error);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}

function wrap<U>(authorize: (req: NextRequest) => Promise<U>, handler: Handler<U>) {
  return async (req: NextRequest, ctx: Context) => {
    try {
      assertSameOrigin(req);
      const user = await authorize(req);
      const params = (await ctx?.params) ?? {};
      if (params.id !== undefined && !z.uuid().safeParse(params.id).success) throw new ApiError(404, "Not found");
      const result = await handler({ req, user, id: params.id });
      if (result instanceof Response) return result;
      return result === undefined ? new NextResponse(null, { status: 204 }) : NextResponse.json(result);
    } catch (error) {
      return toResponse(error);
    }
  };
}

const authenticate = async (req: NextRequest): Promise<SessionUser> => {
  const user = await userFromToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) throw new ApiError(401, "Sign in required");
  return user;
};

export const publicRoute = (handler: Handler<null>) => wrap(async () => null, handler);
export const userRoute = (handler: Handler<SessionUser>) => wrap(authenticate, handler);
export const adminRoute = (handler: Handler<SessionUser>) =>
  wrap(async (req) => {
    const user = await authenticate(req);
    if (user.role !== "admin") throw new ApiError(403, "Admin access required");
    return user;
  }, handler);

export async function readBody<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.output<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON");
  }
  return schema.parse(body);
}

export const created = (data: unknown) => NextResponse.json(data, { status: 201 });
