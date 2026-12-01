-- 0006 admin dashboard: ONE round trip for all dashboard data (no new tables).
-- Why a function: the dashboard needs ~10 counts, 8 module statuses and the
-- latest activity incl. the acting administrator's email (auth.users is not
-- readable by clients). Doing that from the browser would be 15+ requests.
-- SECURITY DEFINER but guarded by is_admin(); anon/non-admin get SQLSTATE 42501.

create function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  res jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;

  with m(module, items, has_content, tables) as (
    values
      ('profile',
        (select count(*) from public.profile_titles),
        exists (select 1 from public.profiles
                where full_name is not null or headline is not null or intro is not null),
        array['profiles','profile_titles']),
      ('about',
        (select count(*) from public.achievements),
        exists (select 1 from public.about_sections where heading is not null or biography is not null),
        array['about_sections','achievements']),
      ('skills',
        (select count(*) from public.skills),
        exists (select 1 from public.skills),
        array['skills','skill_categories']),
      ('experience',
        (select count(*) from public.experiences),
        exists (select 1 from public.experiences),
        array['experiences','experience_items','experience_technologies']),
      ('projects',
        (select count(*) from public.projects),
        exists (select 1 from public.projects),
        array['projects','project_categories','project_roles','project_technologies',
              'project_media','project_items','technologies']),
      ('resume',
        (select count(*) from public.resumes),
        exists (select 1 from public.resumes),
        array['resumes']),
      ('contact',
        (select count(*) from public.social_links),
        exists (select 1 from public.social_links)
          or exists (select 1 from public.profiles where contact_email is not null),
        array['social_links']),
      ('seo',
        (select count(*) from public.seo_pages),
        exists (select 1 from public.seo_settings where site_title is not null or meta_description is not null),
        array['seo_settings','seo_pages'])
  ),
  modules as (
    select jsonb_object_agg(m.module, jsonb_build_object(
      'items', m.items,
      'has_content', m.has_content,
      'published_version', s.version,
      'published_at', s.published_at,
      'last_change', lc.last_change,
      -- empty: nothing to publish; unpublished: content never published;
      -- changes: edited after the current snapshot; published: up to date
      'status', case
        when not m.has_content and s.version is null then 'empty'
        when s.version is null then 'unpublished'
        when lc.last_change > s.published_at then 'changes'
        else 'published' end)) as j
    from m
    left join public.content_snapshots s on s.module = m.module and s.is_current
    left join lateral (
      select max(a.created_at) as last_change
      from public.audit_logs a where a.table_name = any (m.tables)
    ) lc on true
  ),
  activity as (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) as j
    from (
      select a.id, a.table_name, a.action, a.record_id, a.created_at,
             u.email as actor_email,
             coalesce(
               a.new_data ->> 'title', a.old_data ->> 'title',
               a.new_data ->> 'name', a.old_data ->> 'name',
               a.new_data ->> 'company', a.old_data ->> 'company',
               a.new_data ->> 'institution', a.old_data ->> 'institution',
               a.new_data ->> 'platform', a.old_data ->> 'platform',
               a.new_data ->> 'label', a.old_data ->> 'label',
               a.new_data ->> 'full_name', a.old_data ->> 'full_name',
               a.new_data ->> 'heading', a.old_data ->> 'heading',
               a.new_data ->> 'site_title', a.old_data ->> 'site_title',
               a.new_data ->> 'slug', a.old_data ->> 'slug',
               a.new_data ->> 'key', a.old_data ->> 'key'
             ) as record_name
      from public.audit_logs a
      left join auth.users u on u.id = a.actor
      order by a.created_at desc
      limit 10
    ) x
  )
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'projects', (select jsonb_build_object(
                     'total', count(*),
                     'published', count(*) filter (where status = 'published'),
                     'draft', count(*) filter (where status = 'draft'),
                     'archived', count(*) filter (where status = 'archived'))
                   from public.projects),
      'skills', (select count(*) from public.skills),
      'experiences', (select count(*) from public.experiences),
      'education', (select count(*) from public.education),
      'certificates', (select count(*) from public.certificates),
      'awards', (select count(*) from public.awards)),
    'modules', (select j from modules),
    'activity', (select j from activity)
  ) into res;

  return res;
end $$;

revoke all on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;
