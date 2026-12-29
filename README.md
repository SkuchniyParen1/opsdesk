# OpsDesk

A responsive business management dashboard: customers, tasks, team access and analytics.

- **Dashboard**: key numbers, weekly task flow, customer growth, upcoming deadlines
- **Customers**: create, edit, delete, search, filter, sort, paginate
- **Tasks**: status, priority, due date, assignee, linked customer, overdue filter
- **Team** (admin): add people, change roles, deactivate access
- **REST API** behind every screen

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL, Drizzle ORM, Zod, Recharts, Vitest.

## Run locally

Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local   # then set AUTH_SECRET
npm run dev
```

Open http://localhost:3000. With an empty `DATABASE_URL` the app uses an embedded Postgres stored in `./.data`, so there is nothing else to install. Delete that folder to start over.

| Command | Purpose |
| --- | --- |
| `npm test` | API tests against an in-memory Postgres |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build` | Production build |
| `npm run db:setup` | Create tables in `DATABASE_URL`; seed an empty database |

## Deploy (Vercel + Supabase or Neon)

1. Create a PostgreSQL database and copy its pooled connection string.
2. Put `DATABASE_URL` in `.env.local` and run `npm run db:setup` once. An empty database gets sample data when `DEMO_MODE=1`, otherwise a first admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Import the repository in Vercel and set `DATABASE_URL`, `AUTH_SECRET` and, for a public demo only, `DEMO_MODE=1`.

> `DEMO_MODE=1` lets anyone sign in as admin and wipe the data. Never enable it on a real database.

## Access rules

| | Member | Admin |
| --- | --- | --- |
| View everything except Team | yes | yes |
| Create and edit customers | yes | yes |
| Delete customers | no | yes |
| Create tasks | yes | yes |
| Edit and delete tasks | created by or assigned to them | all |
| Manage team | no | yes |

Rules are enforced in the API; the interface only hides what would be rejected.

## REST API

JSON in and out. Authentication is the `session` cookie set by `POST /api/auth/login`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/login` | `{ email, password }` |
| POST | `/api/auth/logout` | |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/customers` | `q, status, sort, order, page, pageSize` |
| GET, PATCH, DELETE | `/api/customers/:id` | DELETE is admin only |
| GET, POST | `/api/tasks` | also `priority, assigneeId, customerId, overdue=1` |
| GET, PATCH, DELETE | `/api/tasks/:id` | |
| GET, POST | `/api/users` | Admin |
| PATCH | `/api/users/:id` | Admin: `{ role, active }` |
| GET | `/api/analytics` | Dashboard numbers |

Lists return `{ data, total, page, pageSize }`. Errors return `{ error, fields? }` with status 400, 401, 403, 404, 409 or 429.

## Structure

```
src/app/(app)     signed-in pages
src/app/api       REST endpoints
src/components    shared interface parts
src/db            schema, migration, sample data, connection
src/lib           auth, permissions, validation, queries
tests             API tests
```

## Security notes

- Passwords hashed with bcrypt; sessions are signed, HTTP-only, SameSite cookies valid for 7 days
- Role and active status are read from the database on each request, so revoking access is immediate
- Failed sign-ins are limited to 8 per 15 minutes for each address and email
- Writes from other origins are rejected; all input is validated with Zod; queries are parameterized
- Row level security is enabled so Supabase's public API cannot read the tables

Not included: password reset emails, self sign-up, file uploads, audit log. Dates use UTC days.
