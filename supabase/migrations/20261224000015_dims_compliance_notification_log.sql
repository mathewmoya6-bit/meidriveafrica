-- DIMS compliance email delivery idempotency log.
create table if not exists public.dims_notification_log (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  school_id uuid not null references public.dims_schools(id) on delete restrict,
  alert_type text not null,
  record_id uuid,
  recipient text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.dims_notification_log enable row level security;
revoke all on table public.dims_notification_log from public, anon, authenticated;
grant select, insert, update on table public.dims_notification_log to service_role;
create index if not exists dims_notification_log_school_created_idx
  on public.dims_notification_log (school_id, created_at desc);
