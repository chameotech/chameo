create table if not exists public.simulation_runs (
 id uuid primary key,
 owner_hash text not null,
 created_at timestamptz not null default now(),
 payload jsonb not null
);
create index if not exists simulation_runs_owner_created on public.simulation_runs(owner_hash, created_at desc);
alter table public.simulation_runs enable row level security;
revoke all on table public.simulation_runs from anon, authenticated;
-- Server-only service role access; no direct browser access.
grant select, insert on table public.simulation_runs to service_role;
