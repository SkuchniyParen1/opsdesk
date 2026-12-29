/** Idempotent DDL matching schema.ts. Applied by `npm run db:setup`, or automatically for the embedded DB. */
export const MIGRATION = `
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'member' check (role in ('admin','member')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text not null,
  email text not null,
  phone text not null default '',
  status text not null default 'lead' check (status in ('lead','active','inactive')),
  monthly_value integer not null default 0 check (monthly_value >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  due_date date,
  customer_id uuid references customers(id) on delete set null,
  assignee_id uuid references users(id) on delete set null,
  created_by_id uuid references users(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists login_attempts (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists customers_status_idx on customers(status);
create index if not exists customers_created_idx on customers(created_at);
create index if not exists tasks_status_idx on tasks(status);
create index if not exists tasks_due_idx on tasks(due_date);
create index if not exists tasks_customer_idx on tasks(customer_id);
create index if not exists tasks_assignee_idx on tasks(assignee_id);
create index if not exists login_attempts_key_idx on login_attempts(key, created_at);
-- Supabase exposes public tables through its own REST API. With RLS on and no
-- policies, only this app's direct connection (the table owner) can read them.
alter table users enable row level security;
alter table customers enable row level security;
alter table tasks enable row level security;
alter table login_attempts enable row level security;
`;
