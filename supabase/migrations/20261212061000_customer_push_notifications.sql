create table if not exists public.customer_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  device_platform text not null check (device_platform in ('android','ios')),
  updated_at timestamptz not null default now()
);
alter table public.customer_push_tokens enable row level security;
grant select, insert, update, delete on public.customer_push_tokens to authenticated;
drop policy if exists "Customers manage their own push tokens" on public.customer_push_tokens;
create policy "Customers manage their own push tokens"
on public.customer_push_tokens for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create table if not exists public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  title text not null,
  body text not null,
  related_record_id uuid,
  route text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists customer_notifications_user_created_idx
on public.customer_notifications(user_id, created_at desc);
alter table public.customer_notifications enable row level security;
grant select, update on public.customer_notifications to authenticated;
drop policy if exists "Customers read their own notifications" on public.customer_notifications;
create policy "Customers read their own notifications"
on public.customer_notifications for select to authenticated
using ((select auth.uid()) = user_id);
drop policy if exists "Customers mark their own notifications read" on public.customer_notifications;
create policy "Customers mark their own notifications read"
on public.customer_notifications for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
