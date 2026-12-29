import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Db } from "./index";
import { customers, loginAttempts, tasks, users } from "./schema";
import type { CustomerStatus, TaskPriority, TaskStatus } from "@/lib/constants";

/** Fixed ids: demo sessions stay valid after a reset. */
export const DEMO_USERS = {
  admin: "00000000-0000-4000-8000-000000000001",
  member: "00000000-0000-4000-8000-000000000002",
} as const;

const DAY = 86_400_000;

const PEOPLE = `Nora Whitfield|Alder & Pine Interiors
Mateo Rivas|Rivas Logistics
Priya Raman|Lumen Dental Group
Jonas Eklund|Nordhaven Coffee
Aisha Bello|Bello Legal
Tom Okafor|Brightline Fitness
Hana Sato|Kumo Studio
Lucas Meyer|Meyer Precision Parts
Elena Petrova|Riverbend Clinics
Sam Doyle|Doyle & Sons Roofing
Ines Carvalho|Atlantic Seafood Co.
Oliver Grant|Grant Property Care
Mei Lin|Paperlane Print
David Moreau|Moreau Vineyards
Fatima Zahra|Zahra Textiles
Ryan Cole|Coleworks Electric
Sofia Marino|Marino Catering
Ben Hartley|Hartley Accounting
Chloe Nguyen|Greenleaf Grocers
Viktor Hale|Halecrest Security
Amara Diallo|Sahel Imports
Peter Lang|Lang Optical
Julia Novak|Novak Travel
Omar Haddad|Haddad Motors
Grace Kim|Kim & Park Architects
Leo Fischer|Fischer Bikes
Tara Singh|Singh Pharmacy
Marcus Webb|Webb Media
Isabel Ortega|Ortega Landscaping
Henry Blake|Blake Marine
Yuki Tanaka|Tanaka Ceramics
Daniel Frost|Frost HVAC
Leila Aziz|Aziz Bakery
Owen Price|Price Tutoring
Carla Mendes|Mendes Cleaning
Noah Bergman|Bergman Outdoor`
  .split("\n")
  .map((l) => l.split("|"));

const TASKS = [
  "Send renewal proposal", "Prepare onboarding checklist", "Follow up on unpaid invoice", "Schedule quarterly review",
  "Update contact details", "Draft service agreement", "Import product catalogue", "Fix shipping address",
  "Collect feedback after launch", "Set up monthly report", "Confirm meeting agenda", "Review support tickets",
  "Share pricing options", "Book site visit", "Verify tax documents", "Migrate old records",
];

/** Small deterministic generator: every reset yields the same dataset, dated relative to today. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

/** Deletes ALL data and inserts the sample dataset. */
export async function seedDemo(db: Db) {
  const rand = rng(7);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * DAY);
  const lockedHash = () => bcrypt.hash(randomBytes(24).toString("hex"), 10);

  const team = [
    { id: DEMO_USERS.admin, name: "Alex Morgan", email: "admin@example.com", role: "admin" as const },
    { id: DEMO_USERS.member, name: "Jamie Lee", email: "member@example.com", role: "member" as const },
    { id: "00000000-0000-4000-8000-000000000003", name: "Robin Clarke", email: "robin@example.com", role: "member" as const },
  ];
  // Demo accounts get random passwords: they are reachable only through the demo login.
  const teamRows = await Promise.all(
    team.map(async (u) => ({ ...u, passwordHash: await lockedHash(), createdAt: ago(200) })),
  );

  const customerRows = PEOPLE.map(([name, company], i) => {
    const r = rand();
    const status: CustomerStatus = r < 0.55 ? "active" : r < 0.85 ? "lead" : "inactive";
    const createdAt = ago(Math.floor((i / PEOPLE.length) ** 1.3 * 170) + 1);
    return {
      name,
      company,
      email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
      phone: `+1 555 01${String(i + 10).padStart(2, "0")}`,
      status,
      monthlyValue: status === "lead" ? 0 : 200 + Math.floor(rand() * 28) * 50,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await db.transaction(async (tx) => {
    await tx.delete(tasks);
    await tx.delete(customers);
    await tx.delete(users);
    await tx.delete(loginAttempts);
    await tx.insert(users).values(teamRows);
    const inserted = await tx.insert(customers).values(customerRows).returning({ id: customers.id });

    await tx.insert(tasks).values(
      Array.from({ length: 56 }, (_, i) => {
        const age = Math.floor(rand() * 54) + 1;
        const done = rand() < (age > 14 ? 0.8 : 0.25);
        const status: TaskStatus = done ? "done" : rand() < 0.45 ? "in_progress" : "todo";
        const completedAt = done ? ago(Math.max(0.1, age - 1 - rand() * 12)) : null;
        const dueIn = done ? 6 - age : Math.floor(rand() * 20) - 4;
        return {
          title: TASKS[i % TASKS.length],
          status,
          priority: pick<TaskPriority>(["low", "medium", "medium", "high"]),
          dueDate: new Date(now + dueIn * DAY).toISOString().slice(0, 10),
          customerId: pick(inserted).id,
          assigneeId: pick(team).id,
          createdById: DEMO_USERS.admin,
          completedAt,
          createdAt: ago(age),
          updatedAt: completedAt ?? ago(age),
        };
      }),
    );
  });
}
