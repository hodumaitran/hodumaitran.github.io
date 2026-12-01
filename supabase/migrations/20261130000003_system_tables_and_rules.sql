-- 0003 snapshots, revisions, audit, triggers and database-level business rules.

-- ------------------------------------------------------ content_snapshots
-- Immutable published payloads. This is the ONLY content anonymous visitors
-- can read (see RLS in 0005). Written exclusively by publish_content().
create table public.content_snapshots (
  id            uuid primary key default gen_random_uuid(),
  module        text not null check (module in
                  ('profile','about','skills','projects','experience','education','awards',
                   'certificates','resume','ai_automation','contact','settings','seo')),
  version       integer not null check (version > 0),
  payload       jsonb not null,
  is_current    boolean not null default false,
  note          text check (char_length(note) <= 300),
  published_by  uuid references auth.users (id) on delete set null,
  published_at  timestamptz not null default now(),
  unique (module, version)
);
create unique index content_snapshots_one_current on public.content_snapshots (module) where is_current;
create index content_snapshots_published_by_idx on public.content_snapshots (published_by);

-- ------------------------------------------------------ content_revisions
-- Previous state of a working record, captured before UPDATE / DELETE.
create table public.content_revisions (
  id          uuid primary key default gen_random_uuid(),
  table_name  text not null,
  record_id   text not null,
  action      text not null check (action in ('update','delete')),
  data        jsonb not null,
  actor       uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index content_revisions_record_idx on public.content_revisions (table_name, record_id, created_at desc);
create index content_revisions_actor_idx on public.content_revisions (actor);

-- ------------------------------------------------------------- audit_logs
create table public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor       uuid references auth.users (id) on delete set null,
  table_name  text not null,
  record_id   text not null,
  action      text not null check (action in ('insert','update','delete')),
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id);
create index audit_logs_actor_idx on public.audit_logs (actor);

-- NOTE: structural rows are inserted BEFORE the audit/revision triggers exist so a
-- fresh database starts with an empty activity log.
-- --------------------------------------------- structural (non-content) rows
-- Singletons and the fixed set of page sections. No portfolio text is seeded
-- here; existing content is migrated by the idempotent seed in Checkpoint 06.
insert into public.site_settings (id) values (true) on conflict do nothing;
insert into public.seo_settings  (id) values (true) on conflict do nothing;
insert into public.profiles      (id) values (true) on conflict do nothing;
insert into public.about_sections (id) values (true) on conflict do nothing;

insert into public.site_sections (key, anchor_id, visible, sort_order) values
  ('hero',          'hero',          true,  0),
  ('about',         'about',         true,  10),
  ('skills',        'skill',         true,  20),
  ('projects',      'project',       true,  30),
  ('ai_automation', 'ai-automation', false, 40),   -- new section, hidden until content exists
  ('timeline',      'timeline',      true,  50),
  ('contact',       'contact',       true,  60)
on conflict do nothing;

-- ------------------------------------------------------------- triggers
-- Row identity for logging: single-row tables use their key column; join
-- tables (composite keys) fall back to a stable text form of the key columns.
create function public.row_key(j jsonb) returns text
language sql immutable as $$
  select coalesce(
    j ->> 'id', j ->> 'key', j ->> 'user_id',
    concat_ws(':', j ->> 'project_id', j ->> 'experience_id', j ->> 'ai_capability_id', j ->> 'technology_id')
  )
$$;

create function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) - 'search' end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) - 'search' end;
  od jsonb;
  nd jsonb;
begin
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into nd
      from jsonb_each(n) e where o -> e.key is distinct from e.value;
    select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into od
      from jsonb_each(o) e where n -> e.key is distinct from e.value;
    if nd = '{}'::jsonb then return new; end if;   -- no-op update
  else
    od := o; nd := n;
  end if;
  insert into public.audit_logs (actor, table_name, record_id, action, old_data, new_data)
  values ((select auth.uid()), tg_table_name, public.row_key(coalesce(n, o)), lower(tg_op), od, nd);
  return coalesce(new, old);
end $$;

create function public.revision_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.content_revisions (table_name, record_id, action, data, actor)
  values (tg_table_name, public.row_key(to_jsonb(old)), lower(tg_op), to_jsonb(old) - 'search', (select auth.uid()));
  return coalesce(new, old);
end $$;

do $$
declare
  t text;
  audited text[] := array[
    'media_assets','site_settings','site_sections','seo_settings','seo_pages','resumes','profiles',
    'profile_titles','about_sections','achievements','social_links','skill_categories','skills',
    'technologies','experiences','experience_items','experience_technologies','education','awards',
    'certificates','project_categories','projects','project_roles','project_technologies',
    'project_media','project_items','ai_capabilities','ai_capability_technologies','ai_capability_media'];
  revised text[] := array[
    'profiles','about_sections','projects','experiences','education','certificates',
    'ai_capabilities','skills','resumes'];
begin
  -- updated_at maintenance for every table that has the column
  for t in
    select c.table_name from information_schema.columns c
    where c.table_schema = 'public' and c.column_name = 'updated_at'
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
                   t || '_set_updated_at', t);
  end loop;
  foreach t in array audited loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_trigger()',
                   t || '_audit', t);
  end loop;
  foreach t in array revised loop
    execute format('create trigger %I before update or delete on public.%I for each row execute function public.revision_trigger()',
                   t || '_revision', t);
  end loop;
end $$;

-- ------------------------------------------------------- business rules
-- projects: stamp published_at the first time a project becomes published.
create function public.projects_stamp_published() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger projects_stamp_published before insert or update on public.projects
  for each row execute function public.projects_stamp_published();

-- resumes: the file must be a PDF; an active resume cannot be deleted.
create function public.resumes_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.is_active then
      raise exception 'Cannot delete the active resume; activate another version first'
        using errcode = '23514';
    end if;
    return old;
  end if;
  if not exists (select 1 from public.media_assets m
                 where m.id = new.media_id and m.mime_type = 'application/pdf') then
    raise exception 'Resume media must be a PDF' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger resumes_guard before insert or update of media_id on public.resumes
  for each row execute function public.resumes_guard();
create trigger resumes_guard_delete before delete on public.resumes
  for each row execute function public.resumes_guard();

-- Atomically make one resume the active one for its language. SECURITY INVOKER:
-- RLS applies, so only administrators can call it successfully.
create function public.activate_resume(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare lang text;
begin
  select language into lang from public.resumes where id = p_id;
  if lang is null then
    raise exception 'Resume % not found', p_id using errcode = 'P0002';
  end if;
  update public.resumes set is_active = false where language = lang and is_active and id <> p_id;
  update public.resumes set is_active = true where id = p_id;
end $$;
revoke all on function public.activate_resume(uuid) from public, anon;
grant execute on function public.activate_resume(uuid) to authenticated;

-- media: refuse to delete a file that the CURRENT published snapshots still
-- reference (working-table references are covered by foreign keys).
create function public.media_assets_protect() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.content_snapshots s
             where s.is_current and s.payload::text like '%' || old.storage_path || '%') then
    raise exception 'Media % is used by published content', old.storage_path
      using errcode = '23503';
  end if;
  return old;
end $$;
create trigger media_assets_protect before delete on public.media_assets
  for each row execute function public.media_assets_protect();
