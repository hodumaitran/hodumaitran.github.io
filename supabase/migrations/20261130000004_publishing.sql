-- 0004 publishing: build immutable snapshots from the working tables.
-- Only rows that are visible / status='published' enter a snapshot, so editing
-- a published record never changes what the public sees until publish_content()
-- runs again. All requested modules are published in ONE transaction.

create function public.build_module_payload(p_module text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare result jsonb;
begin
  case p_module
  when 'profile' then
    select jsonb_build_object(
      'full_name', p.full_name, 'display_name', p.display_name, 'headline', p.headline,
      'intro', p.intro, 'summary', p.summary,
      'avatar', public.media_json(p.avatar_media_id), 'cover', public.media_json(p.cover_media_id),
      'location', p.location, 'years_experience', p.years_experience,
      'availability_status', p.availability_status, 'availability_message', p.availability_message,
      'primary_cta', jsonb_build_object('label', p.primary_cta_label, 'url', p.primary_cta_url),
      'secondary_cta', jsonb_build_object('label', p.secondary_cta_label, 'url', p.secondary_cta_url),
      'contact_email', p.contact_email, 'phone', p.phone,
      'titles', (select coalesce(jsonb_agg(t.title order by t.sort_order, t.created_at), '[]'::jsonb)
                 from public.profile_titles t where t.visible))
    into result from public.profiles p;

  when 'about' then
    select jsonb_build_object(
      'heading', a.heading, 'heading_highlight', a.heading_highlight, 'subtitle', a.subtitle,
      'biography', a.biography, 'summary', a.summary, 'career_objectives', a.career_objectives,
      'highlights', a.highlights, 'image', public.media_json(a.image_media_id),
      'achievements', (select coalesce(jsonb_agg(jsonb_build_object(
                          'label', x.label, 'value', x.value, 'icon', x.icon)
                          order by x.sort_order, x.created_at), '[]'::jsonb)
                       from public.achievements x where x.visible))
    into result from public.about_sections a;

  when 'skills' then
    select jsonb_build_object('categories', coalesce(jsonb_agg(jsonb_build_object(
      'name', c.name, 'slug', c.slug, 'description', c.description, 'icon', c.icon,
      'skills', (select coalesce(jsonb_agg(jsonb_build_object(
                   'name', s.name, 'slug', s.slug, 'icon', s.icon, 'description', s.description,
                   'docs_url', s.docs_url, 'featured', s.featured,
                   'icon_media', public.media_json(s.icon_media_id),
                   'icon_dark_media', public.media_json(s.icon_dark_media_id))
                   order by s.sort_order, s.created_at), '[]'::jsonb)
                 from public.skills s where s.category_id = c.id and s.visible))
      order by c.sort_order, c.created_at), '[]'::jsonb))
    into result from public.skill_categories c where c.visible;

  when 'projects' then
    select jsonb_build_object(
      'categories', (select coalesce(jsonb_agg(jsonb_build_object('name', k.name, 'slug', k.slug)
                              order by k.sort_order, k.name), '[]'::jsonb) from public.project_categories k),
      'projects', (select coalesce(jsonb_agg(jsonb_build_object(
        'slug', p.slug, 'title', p.title, 'short_description', p.short_description,
        'full_description', p.full_description,
        'category', (select k.slug from public.project_categories k where k.id = p.category_id),
        'project_type', p.project_type, 'project_status', p.project_status, 'client', p.client,
        'start_date', p.start_date, 'end_date', p.end_date,
        'thumbnail', public.media_json(p.thumbnail_media_id), 'cover', public.media_json(p.cover_media_id),
        'video_url', p.video_url, 'live_url', p.live_url,
        'repo_url', case when p.hide_repo_link then null else p.repo_url end,
        'demo_url', p.demo_url, 'docs_url', p.docs_url, 'architecture', p.architecture,
        'featured', p.featured, 'published_at', p.published_at,
        'seo_title', p.seo_title, 'seo_description', p.seo_description,
        'roles', (select coalesce(jsonb_agg(r.role order by r.sort_order), '[]'::jsonb)
                  from public.project_roles r where r.project_id = p.id),
        'technologies', (select coalesce(jsonb_agg(t.name order by pt.sort_order), '[]'::jsonb)
                         from public.project_technologies pt join public.technologies t on t.id = pt.technology_id
                         where pt.project_id = p.id),
        'gallery', (select coalesce(jsonb_agg(jsonb_build_object('media', public.media_json(m.media_id), 'alt', m.alt_text)
                                              order by m.sort_order), '[]'::jsonb)
                    from public.project_media m where m.project_id = p.id),
        'items', (select coalesce(jsonb_agg(jsonb_build_object('kind', i.kind, 'body', i.body)
                                            order by i.kind, i.sort_order), '[]'::jsonb)
                  from public.project_items i where i.project_id = p.id))
        order by p.sort_order, p.published_at desc), '[]'::jsonb)
        from public.projects p where p.status = 'published'))
    into result;

  when 'experience' then
    select jsonb_build_object('experiences', coalesce(jsonb_agg(jsonb_build_object(
      'company', e.company, 'logo', public.media_json(e.company_logo_media_id), 'position', e.position,
      'employment_type', e.employment_type, 'location', e.location,
      'start_date', e.start_date, 'end_date', e.end_date, 'is_current', e.is_current,
      'company_url', e.company_url, 'description', e.description,
      'responsibilities', (select coalesce(jsonb_agg(i.body order by i.sort_order), '[]'::jsonb)
                           from public.experience_items i where i.experience_id = e.id and i.kind = 'responsibility'),
      'achievements', (select coalesce(jsonb_agg(i.body order by i.sort_order), '[]'::jsonb)
                       from public.experience_items i where i.experience_id = e.id and i.kind = 'achievement'),
      'technologies', (select coalesce(jsonb_agg(t.name order by et.sort_order), '[]'::jsonb)
                       from public.experience_technologies et join public.technologies t on t.id = et.technology_id
                       where et.experience_id = e.id))
      order by e.sort_order, e.start_date desc), '[]'::jsonb))
    into result from public.experiences e where e.status = 'published';

  when 'education' then
    select jsonb_build_object('education', coalesce(jsonb_agg(jsonb_build_object(
      'institution', d.institution, 'logo', public.media_json(d.logo_media_id), 'degree', d.degree,
      'major', d.major, 'gpa', d.gpa, 'start_date', d.start_date, 'end_date', d.end_date,
      'description', d.description) order by d.sort_order, d.start_date desc nulls last), '[]'::jsonb))
    into result from public.education d where d.visible;

  when 'awards' then
    select jsonb_build_object('awards', coalesce(jsonb_agg(jsonb_build_object(
      'title', a.title, 'issuer', a.issuer, 'awarded_on', a.awarded_on, 'end_date', a.end_date,
      'description', a.description) order by a.sort_order, a.awarded_on desc nulls last), '[]'::jsonb))
    into result from public.awards a where a.visible;

  when 'certificates' then
    select jsonb_build_object('certificates', coalesce(jsonb_agg(jsonb_build_object(
      'name', c.name, 'issuer', c.issuer, 'issue_date', c.issue_date, 'expiration_date', c.expiration_date,
      'credential_id', c.credential_id, 'verify_url', c.verify_url, 'media', public.media_json(c.media_id))
      order by c.sort_order, c.issue_date desc nulls last), '[]'::jsonb))
    into result from public.certificates c where c.visible;

  when 'resume' then
    select jsonb_build_object('resumes', coalesce(jsonb_agg(jsonb_build_object(
      'language', r.language, 'title', r.title, 'version', r.version,
      'uploaded_at', r.uploaded_at, 'media', public.media_json(r.media_id)) order by r.language), '[]'::jsonb))
    into result from public.resumes r where r.is_active;

  when 'ai_automation' then
    select jsonb_build_object('capabilities', coalesce(jsonb_agg(jsonb_build_object(
      'slug', a.slug, 'title', a.title, 'category', a.category, 'description', a.description,
      'business_problem', a.business_problem, 'solution', a.solution,
      'workflow_architecture', a.workflow_architecture, 'ai_models', a.ai_models,
      'integrations', a.integrations, 'automation_capabilities', a.automation_capabilities,
      'business_impact', a.business_impact, 'demo_url', a.demo_url,
      'related_project', (select p.slug from public.projects p
                          where p.id = a.related_project_id and p.status = 'published'),
      'technologies', (select coalesce(jsonb_agg(t.name order by act.sort_order), '[]'::jsonb)
                       from public.ai_capability_technologies act join public.technologies t on t.id = act.technology_id
                       where act.ai_capability_id = a.id),
      'media', (select coalesce(jsonb_agg(jsonb_build_object('media', public.media_json(m.media_id), 'alt', m.alt_text)
                                          order by m.sort_order), '[]'::jsonb)
                from public.ai_capability_media m where m.ai_capability_id = a.id))
      order by a.sort_order, a.created_at), '[]'::jsonb))
    into result from public.ai_capabilities a where a.status = 'published';

  when 'contact' then
    select jsonb_build_object('social_links', coalesce(jsonb_agg(jsonb_build_object(
      'platform', l.platform, 'icon', l.icon, 'url', l.url, 'show_in_hero', l.show_in_hero,
      'show_in_contact', l.show_in_contact, 'show_in_footer', l.show_in_footer)
      order by l.sort_order, l.created_at), '[]'::jsonb))
    into result from public.social_links l where l.visible;

  when 'settings' then
    select jsonb_build_object(
      'site_name', s.site_name, 'logo', public.media_json(s.logo_media_id), 'footer_text', s.footer_text,
      'copyright_holder', s.copyright_holder, 'default_theme', s.default_theme,
      'default_language', s.default_language, 'contact_email_to', s.contact_email_to,
      'sections', (select coalesce(jsonb_agg(jsonb_build_object(
                     'key', x.key, 'anchor_id', x.anchor_id, 'nav_label', x.nav_label,
                     'title_prefix', x.title_prefix, 'title_highlight', x.title_highlight)
                     order by x.sort_order), '[]'::jsonb)
                   from public.site_sections x where x.visible))
    into result from public.site_settings s;

  when 'seo' then
    select jsonb_build_object(
      'site_title', s.site_title, 'meta_description', s.meta_description, 'author', s.author,
      'canonical_url', s.canonical_url, 'og_title', s.og_title, 'og_description', s.og_description,
      'og_image', public.media_json(s.og_image_media_id), 'twitter_card', s.twitter_card,
      'twitter_handle', s.twitter_handle, 'favicon', public.media_json(s.favicon_media_id),
      'robots_index', s.robots_index, 'robots_follow', s.robots_follow,
      'pages', (select coalesce(jsonb_agg(jsonb_build_object(
                  'page_key', g.page_key, 'title', g.title, 'description', g.description,
                  'og_image', public.media_json(g.og_image_media_id), 'robots_index', g.robots_index)
                  order by g.page_key), '[]'::jsonb) from public.seo_pages g))
    into result from public.seo_settings s;

  else
    raise exception 'Unknown module %', p_module using errcode = '22023';
  end case;
  return result;
end $$;
revoke all on function public.build_module_payload(text) from public, anon, authenticated;

create function public.publish_content(p_modules text[] default null, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  all_modules constant text[] := array['profile','about','skills','projects','experience','education',
    'awards','certificates','resume','ai_automation','contact','settings','seo'];
  m text;
  v integer;
  res jsonb := '{}'::jsonb;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('publish_content'));
  foreach m in array coalesce(p_modules, all_modules) loop
    if m <> all (all_modules) then
      raise exception 'Unknown module %', m using errcode = '22023';
    end if;
    select coalesce(max(version), 0) + 1 into v from public.content_snapshots where module = m;
    update public.content_snapshots set is_current = false where module = m and is_current;
    insert into public.content_snapshots (module, version, payload, is_current, note, published_by)
    values (m, v, public.build_module_payload(m), true, p_note, (select auth.uid()));
    res := res || jsonb_build_object(m, v);
  end loop;
  return res;
end $$;
revoke all on function public.publish_content(text[], text) from public, anon;
grant execute on function public.publish_content(text[], text) to authenticated;

-- Restoring never rewrites history: the old payload becomes a NEW current version.
create function public.restore_snapshot(p_module text, p_version integer) returns integer
language plpgsql security definer set search_path = ''
as $$
declare old_payload jsonb; v integer;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('publish_content'));
  select payload into old_payload from public.content_snapshots where module = p_module and version = p_version;
  if old_payload is null then
    raise exception 'Snapshot % v% not found', p_module, p_version using errcode = 'P0002';
  end if;
  select max(version) + 1 into v from public.content_snapshots where module = p_module;
  update public.content_snapshots set is_current = false where module = p_module and is_current;
  insert into public.content_snapshots (module, version, payload, is_current, note, published_by)
  values (p_module, v, old_payload, true, format('Restored from v%s', p_version), (select auth.uid()));
  return v;
end $$;
revoke all on function public.restore_snapshot(text, integer) from public, anon;
grant execute on function public.restore_snapshot(text, integer) to authenticated;

-- Single round-trip read used by the public site: { module: payload, ... }.
create function public.get_published_site() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(module, payload), '{}'::jsonb)
         || jsonb_build_object('_published_at', max(published_at))
  from public.content_snapshots where is_current
$$;
revoke all on function public.get_published_site() from public;
grant execute on function public.get_published_site() to anon, authenticated;
