revoke insert on public.remittance_cancellation_requests from authenticated;
grant insert (remittance_request_id,user_id,reason) on public.remittance_cancellation_requests to authenticated;
drop policy if exists "Customers request own remittance cancellation" on public.remittance_cancellation_requests;
create policy "Customers request own remittance cancellation" on public.remittance_cancellation_requests
for insert to authenticated with check (
  (select auth.uid()) = user_id
  and status = 'pending'
  and admin_notes is null
  and reviewed_by is null
  and reviewed_at is null
  and exists (
    select 1 from public.remittance_requests r
    where r.id=remittance_request_id and r.user_id=(select auth.uid())
    and r.status in ('pending','processing')
  )
);

revoke insert on public.refund_requests from authenticated;
grant insert (remittance_request_id,user_id,reason) on public.refund_requests to authenticated;
drop policy if exists "Customers request own remittance refund" on public.refund_requests;
create policy "Customers request own remittance refund" on public.refund_requests
for insert to authenticated with check (
  (select auth.uid()) = user_id
  and status = 'pending'
  and admin_notes is null
  and reviewed_by is null
  and reviewed_at is null
  and exists (
    select 1 from public.remittance_requests r
    where r.id=remittance_request_id and r.user_id=(select auth.uid()) and r.status='failed'
  )
);