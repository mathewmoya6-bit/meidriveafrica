-- =====================================================
-- payments table
-- Tracks every STK push attempt, pending -> completed/failed
-- =====================================================
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  checkout_request_id text unique not null,
  merchant_request_id text,
  phone text not null,
  amount numeric not null,
  amount_confirmed numeric,
  confirmed_phone text,
  course_id bigint not null,
  user_id uuid not null references auth.users(id),
  user_email text,
  course_name text,
  status text not null default 'pending' check (status in ('pending','completed','failed')),
  transaction_id text,
  failure_reason text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_payments_checkout_request_id on public.payments(checkout_request_id);
create index if not exists idx_payments_user_id on public.payments(user_id);

-- =====================================================
-- enrollments table
-- One row per (user, course). Upserted on payment confirmation
-- or immediately for free courses.
-- =====================================================
create table if not exists public.enrollments (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  course_id bigint not null,
  amount_paid numeric default 0,
  transaction_id text,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists idx_enrollments_user_id on public.enrollments(user_id);

-- =====================================================
-- Row Level Security
-- The backend uses the SERVICE ROLE key (bypasses RLS) for writes.
-- These policies only govern what the frontend (anon/authenticated
-- key) can read directly via supabase.js.
-- =====================================================
alter table public.payments enable row level security;
alter table public.enrollments enable row level security;

create policy "Users can view their own payments"
  on public.payments for select
  using (auth.uid() = user_id);

create policy "Users can view their own enrollments"
  on public.enrollments for select
  using (auth.uid() = user_id);

-- No insert/update/delete policies for anon/authenticated roles:
-- all writes to these two tables happen server-side only.
