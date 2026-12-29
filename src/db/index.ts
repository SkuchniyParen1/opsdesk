import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";
import { MIGRATION } from "./migration";
import { seedDemo } from "./seed";

export type Db = PgliteDatabase<typeof schema>;

export const isDemo = () => process.env.DEMO_MODE === "1";

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ default: postgres }, { drizzle }] = await Promise.all([
      import("postgres"),
      import("drizzle-orm/postgres-js"),
    ]);
    // prepare:false keeps it compatible with transaction poolers (Supabase, PgBouncer).
    const client = postgres(url, { prepare: false, max: 5, idle_timeout: 20 });
    return drizzle(client, { schema }) as unknown as Db;
  }

  if (process.env.VERCEL) throw new Error("DATABASE_URL is required when deployed");

  const [{ PGlite }, { drizzle }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
  ]);
  const client = await PGlite.create(process.env.PGLITE_DIR ?? "./.data");
  await client.exec(MIGRATION);
  const db = drizzle(client, { schema });
  if (isDemo() && (await db.$count(schema.users)) === 0) await seedDemo(db);
  return db;
}

// Survives hot reloads in development, so the embedded DB is opened only once.
const store = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__db ??= connect().catch((e) => {
    store.__db = undefined;
    throw e;
  });
  return store.__db;
}
