-- 0007 publish support: which UNPUBLISHED media files are actually used by content.
-- The admin app copies exactly these objects from media-private to media-public
-- right before publish_content(), so drafts that were uploaded but never used
-- stay private. No new tables.
create function public.media_pending_publish() returns table (id uuid, storage_path text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required' using errcode = '42501';
  end if;
  return query
  select m.id, m.storage_path
  from public.media_assets m
  where m.published_at is null
    and m.id in (
      select avatar_media_id from public.profiles
      union select cover_media_id from public.profiles
      union select image_media_id from public.about_sections
      union select icon_media_id from public.skills
      union select icon_dark_media_id from public.skills
      union select company_logo_media_id from public.experiences
      union select logo_media_id from public.education
      union select media_id from public.certificates
      union select thumbnail_media_id from public.projects
      union select cover_media_id from public.projects
      union select media_id from public.project_media
      union select media_id from public.resumes where is_active
      union select logo_media_id from public.site_settings
    );
end $$;
revoke all on function public.media_pending_publish() from public, anon;
grant execute on function public.media_pending_publish() to authenticated;
