/** Creates tables in DATABASE_URL and, on an empty database, adds demo data or the first admin. */
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Db } from "../src/db";
import { MIGRATION } from "../src/db/migration";
import * as schema from "../src/db/schema";
import { seedDemo } from "../src/db/seed";
import { userCreate } from "../src/lib/validation";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // optional file
  }
}

async function main() {
  const { DATABASE_URL, DEMO_MODE, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!DATABASE_URL) throw new Error("Set DATABASE_URL first. The embedded local database needs no setup.");

  const client = postgres(DATABASE_URL, { prepare: false, max: 1, onnotice: () => {} });
  try {
    await client.unsafe(MIGRATION);
    console.log("Tables are ready.");
    const db = drizzle(client, { schema }) as unknown as Db;
    if ((await db.$count(schema.users)) > 0) {
      console.log("Users already exist, nothing to seed.");
    } else if (DEMO_MODE === "1") {
      await seedDemo(db);
      console.log("Demo data added.");
    } else {
      const { password, ...admin } = userCreate.parse({
        name: "Admin",
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: "admin",
      });
      await db.insert(schema.users).values({ ...admin, passwordHash: await bcrypt.hash(password, 10) });
      console.log(`Admin ${admin.email} created.`);
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
