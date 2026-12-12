-- Customer cancellation and refund requests. All money movement is performed by
-- authenticated, role-checked transactional functions below.
create table if not exists public.remittance_cancellation_requests (
  id uuid primary key default gen_random_uuid(),
  remittance_request_id uuid not null references public.remittance_requests(id),
  user_id uuid not null references auth.users(id),
  reason text not null check (char_length(trim(reason)) between 5 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_notes text,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists one_pending_remittance_cancellation
on public.remittance_cancellation_requests(remittance_request_id) where status='pending';
alter table public.remittance_cancellation_requests enable row level security;
grant select, insert on public.remittance_cancellation_requests to authenticated;
drop policy if exists "Customers view own cancellation requests" on public.remittance_cancellation_requests;
create policy "Customers view own cancellation requests" on public.remittance_cancellation_requests
for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Admins view cancellation requests" on public.remittance_cancellation_requests;
create policy "Admins view cancellation requests" on public.remittance_cancellation_requests
for select to authenticated using (exists (
  select 1 from public.user_roles ur where ur.user_id=(select auth.uid())
  and ur.role in ('super_admin','admin','compliance','operations','finance')
));
drop policy if exists "Customers request own remittance cancellation" on public.remittance_cancellation_requests;
create policy "Customers request own remittance cancellation" on public.remittance_cancellation_requests
for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.remittance_requests r
    where r.id=remittance_request_id and r.user_id=(select auth.uid())
    and r.status in ('pending','processing')
  )
);

create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  remittance_request_id uuid not null references public.remittance_requests(id),
  user_id uuid not null references auth.users(id),
  reason text not null check (char_length(trim(reason)) between 5 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_notes text,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists one_pending_refund_request
on public.refund_requests(remittance_request_id) where status='pending';
alter table public.refund_requests enable row level security;
grant select, insert on public.refund_requests to authenticated;
drop policy if exists "Customers view own refund requests" on public.refund_requests;
create policy "Customers view own refund requests" on public.refund_requests
for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Admins view refund requests" on public.refund_requests;
create policy "Admins view refund requests" on public.refund_requests
for select to authenticated using (exists (
  select 1 from public.user_roles ur where ur.user_id=(select auth.uid())
  and ur.role in ('super_admin','admin','compliance','operations','finance')
));
drop policy if exists "Customers request own remittance refund" on public.refund_requests;
create policy "Customers request own remittance refund" on public.refund_requests
for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.remittance_requests r
    where r.id=remittance_request_id and r.user_id=(select auth.uid()) and r.status='failed'
  )
);

create or replace function public.request_remittance_cancellation(p_request_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid := auth.uid(); v_request public.remittance_requests%rowtype; v_id uuid;
begin
  if v_user is null then raise exception 'Customer sign-in is required.'; end if;
  if char_length(trim(coalesce(p_reason,''))) not between 5 and 1000 then raise exception 'Enter a cancellation reason (5 to 1000 characters).'; end if;
  select * into v_request from public.remittance_requests r where r.id=p_request_id and r.user_id=v_user for update;
  if not found then raise exception 'Remittance request not found.'; end if;
  if v_request.status not in ('pending','processing') then raise exception 'This remittance can no longer be cancelled.'; end if;
  insert into public.remittance_cancellation_requests(remittance_request_id,user_id,reason)
  values(p_request_id,v_user,trim(p_reason)) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.admin_review_remittance_cancellation(
  p_cancellation_id uuid, p_decision text, p_notes text default null, p_confirm_payout_not_sent boolean default false
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_admin uuid:=auth.uid(); v_cancel public.remittance_cancellation_requests%rowtype;
  v_req public.remittance_requests%rowtype; v_wallet public.wallets%rowtype; v_tx uuid;
begin
  if v_admin is null or not exists(select 1 from public.user_roles ur where ur.user_id=v_admin and ur.role in ('super_admin','admin','compliance','operations','finance')) then
    raise exception 'Administrator access is required.';
  end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid cancellation decision.'; end if;
  select * into v_cancel from public.remittance_cancellation_requests c where c.id=p_cancellation_id for update;
  if not found or v_cancel.status<>'pending' then raise exception 'Pending cancellation request not found.'; end if;
  if p_decision='rejected' then
    update public.remittance_cancellation_requests set status='rejected',admin_notes=nullif(trim(coalesce(p_notes,'')),''),reviewed_by=v_admin,reviewed_at=now() where id=p_cancellation_id;
    return null;
  end if;
  select * into v_req from public.remittance_requests r where r.id=v_cancel.remittance_request_id for update;
  if v_req.status not in ('pending','processing') then raise exception 'Remittance is no longer eligible for cancellation.'; end if;
  if v_req.status='processing' and p_confirm_payout_not_sent is distinct from true then
    raise exception 'Confirm that the payout has not been sent before cancelling a processing remittance.';
  end if;
  if v_req.wallet_debit_transaction_id is null then raise exception 'No original wallet debit was found.'; end if;
  if exists(select 1 from public.remittance_funds_ledger l where l.request_id=v_req.id and l.bucket='holding' and l.direction='debit') then
    raise exception 'Held funds have already been released; cancellation cannot refund this request.';
  end if;
  select * into v_wallet from public.wallets w where w.user_id=v_req.user_id and w.currency='AED' and w.status='active' for update;
  if not found then raise exception 'Customer has no active AED wallet for the refund.'; end if;
  insert into public.wallet_transactions(wallet_id,user_id,entry_type,amount,currency,status,reference_type,reference_id,description)
  values(v_wallet.id,v_req.user_id,'refund_credit',v_req.total_payable_aed,'AED','posted','remittance_request',v_req.id,'Refund after approved customer cancellation')
  returning id into v_tx;
  insert into public.remittance_funds_ledger(request_id,user_id,bucket,direction,amount,currency,description,created_by)
  values(v_req.id,v_req.user_id,'holding','debit',v_req.total_payable_aed,'AED','Held funds released after approved cancellation',v_admin);
  update public.remittance_requests set status='refunded',wallet_refund_transaction_id=v_tx,refunded_at=now(),processed_by=v_admin,
    admin_notes=nullif(trim(coalesce(p_notes,'')),''),updated_at=now() where id=v_req.id;
  update public.remittance_cancellation_requests set status='approved',admin_notes=nullif(trim(coalesce(p_notes,'')),''),reviewed_by=v_admin,reviewed_at=now() where id=p_cancellation_id;
  return v_tx;
end;
$$;

create or replace function public.request_remittance_refund(p_request_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_req public.remittance_requests%rowtype; v_id uuid;
begin
  if v_user is null then raise exception 'Customer sign-in is required.'; end if;
  if char_length(trim(coalesce(p_reason,''))) not between 5 and 1000 then raise exception 'Enter a refund reason (5 to 1000 characters).'; end if;
  select * into v_req from public.remittance_requests r where r.id=p_request_id and r.user_id=v_user for update;
  if not found or v_req.status<>'failed' or v_req.wallet_debit_transaction_id is null or v_req.wallet_refund_transaction_id is not null then
    raise exception 'This remittance is not eligible for a refund request.';
  end if;
  insert into public.refund_requests(remittance_request_id,user_id,reason)
  values(p_request_id,v_user,trim(p_reason)) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.admin_process_refund(p_refund_request_id uuid, p_decision text, p_notes text default null)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_admin uuid:=auth.uid(); v_refund public.refund_requests%rowtype;
  v_req public.remittance_requests%rowtype; v_wallet public.wallets%rowtype; v_tx uuid;
begin
  if v_admin is null or not exists(select 1 from public.user_roles ur where ur.user_id=v_admin and ur.role in ('super_admin','admin','compliance','operations','finance')) then
    raise exception 'Administrator access is required.';
  end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid refund decision.'; end if;
  select * into v_refund from public.refund_requests f where f.id=p_refund_request_id for update;
  if not found or v_refund.status<>'pending' then raise exception 'Pending refund request not found.'; end if;
  if p_decision='rejected' then
    update public.refund_requests set status='rejected',admin_notes=nullif(trim(coalesce(p_notes,'')),''),reviewed_by=v_admin,reviewed_at=now() where id=p_refund_request_id;
    return null;
  end if;
  select * into v_req from public.remittance_requests r where r.id=v_refund.remittance_request_id for update;
  if v_req.status<>'failed' or v_req.wallet_debit_transaction_id is null or v_req.wallet_refund_transaction_id is not null then
    raise exception 'Remittance is not eligible for refund processing.';
  end if;
  if exists(select 1 from public.remittance_funds_ledger l where l.request_id=v_req.id and l.bucket='holding' and l.direction='debit') then
    raise exception 'Held funds have already been released for this remittance.';
  end if;
  select * into v_wallet from public.wallets w where w.user_id=v_req.user_id and w.currency='AED' and w.status='active' for update;
  if not found then raise exception 'Customer has no active AED wallet for the refund.'; end if;
  insert into public.wallet_transactions(wallet_id,user_id,entry_type,amount,currency,status,reference_type,reference_id,description)
  values(v_wallet.id,v_req.user_id,'refund_credit',v_req.total_payable_aed,'AED','posted','remittance_request',v_req.id,'Refund processed after customer request')
  returning id into v_tx;
  insert into public.remittance_funds_ledger(request_id,user_id,bucket,direction,amount,currency,description,created_by)
  values(v_req.id,v_req.user_id,'holding','debit',v_req.total_payable_aed,'AED','Held funds released with approved refund',v_admin);
  update public.remittance_requests set status='refunded',wallet_refund_transaction_id=v_tx,refunded_at=now(),processed_by=v_admin,
    admin_notes=nullif(trim(coalesce(p_notes,'')),''),updated_at=now() where id=v_req.id;
  update public.refund_requests set status='approved',admin_notes=nullif(trim(coalesce(p_notes,'')),''),reviewed_by=v_admin,reviewed_at=now() where id=p_refund_request_id;
  return v_tx;
end;
$$;

revoke update on public.customer_notifications from authenticated;
grant update (is_read) on public.customer_notifications to authenticated;

revoke all on function public.request_remittance_cancellation(uuid,text) from public, anon;
revoke all on function public.admin_review_remittance_cancellation(uuid,text,text,boolean) from public, anon;
revoke all on function public.request_remittance_refund(uuid,text) from public, anon;
revoke all on function public.admin_process_refund(uuid,text,text) from public, anon;
grant execute on function public.request_remittance_cancellation(uuid,text) to authenticated;
grant execute on function public.admin_review_remittance_cancellation(uuid,text,text,boolean) to authenticated;
grant execute on function public.request_remittance_refund(uuid,text) to authenticated;
grant execute on function public.admin_process_refund(uuid,text,text) to authenticated;
