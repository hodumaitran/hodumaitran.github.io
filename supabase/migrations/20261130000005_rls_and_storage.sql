-- 0005 Row Level Security, table grants and storage.
-- Defence in depth: (1) grants - anon gets almost nothing, (2) RLS - every
-- table has it enabled, (3) is_admin() - the single authorization primitive.

-- ----------------------------------------------------------------- grants
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ------------------------------------------------------------------- RLS
do $$
declare
  t text;
  -- tables administrators may fully manage (everything except the four below)
  special constant text[] := array['admin_users','content_snapshots','content_revisions','audit_logs'];
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    if t <> all (special) then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format($p$create policy "admin full access" on public.%I
                        for all to authenticated
                        using ((select public.is_admin()))
                        with check ((select public.is_admin()))$p$, t);
    end if;
  end loop;
end $$;

-- admin_users: a signed-in user may see ONLY their own row; nobody can write
-- through the API (rows are created with the service_role key).
grant select on public.admin_users to authenticated;
create policy "read own membership" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

-- content_snapshots: the public read model. Anonymous visitors see only the
-- current snapshot of each module; administrators also see history. No client
-- INSERT/UPDATE/DELETE: writes go through publish_content()/restore_snapshot().
grant select on public.content_snapshots to anon, authenticated;
create policy "public reads current snapshots" on public.content_snapshots
  for select to anon, authenticated using (is_current);
create policy "admin reads snapshot history" on public.content_snapshots
  for select to authenticated using ((select public.is_admin()));

-- revisions and audit trail: administrators may read, nobody may write.
grant select on public.content_revisions, public.audit_logs to authenticated;
create policy "admin reads revisions" on public.content_revisions
  for select to authenticated using ((select public.is_admin()));
create policy "admin reads audit log" on public.audit_logs
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- storage
-- media-private: every upload lands here; administrators only.
-- media-public : receives a copy when media is published; world-readable by
--                object URL (public bucket) but NOT listable and only
--                administrators can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media-private', 'media-private', false, 5242880,
     array['image/webp','image/png','image/jpeg','application/pdf']),
  ('media-public',  'media-public',  true,  5242880,
     array['image/webp','image/png','image/jpeg','application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "admin manages private media" on storage.objects
  for all to authenticated
  using (bucket_id = 'media-private' and (select public.is_admin()))
  with check (bucket_id = 'media-private' and (select public.is_admin())
              and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png|jpg|pdf)$');

create policy "admin manages public media" on storage.objects
  for all to authenticated
  using (bucket_id = 'media-public' and (select public.is_admin()))
  with check (bucket_id = 'media-public' and (select public.is_admin())
              and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png|jpg|pdf)$');
