do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='remittance_cancellation_requests'
  ) then
    alter publication supabase_realtime add table public.remittance_cancellation_requests;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='refund_requests'
  ) then
    alter publication supabase_realtime add table public.refund_requests;
  end if;
end $$;