-- 0001 foundations: helpers, admin allow-list, media registry.
-- Authorization model: a user is an administrator iff a row exists in
-- public.admin_users. Rows can only be created with the service_role key
-- (see docs/cms/local-development.md "Provisioning the first administrator").
-- Nothing here ever reads user_metadata (client-writable).

-- ---------------------------------------------------------------- helpers
create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Only http(s) URLs.
create function public.is_http_url(u text) returns boolean
language sql immutable as $$
  select u is null or u ~* '^https?://[^\s<>"'']+$'
$$;

-- http(s), mailto:, tel:, in-page anchor (#x) or same-site absolute path (/x).
-- Rejects javascript:, data:, vbscript:, protocol-relative (//host), etc.
create function public.is_safe_link(u text) returns boolean
language sql immutable as $$
  select u is null
      or u ~* '^https?://[^\s<>"'']+$'
      or u ~* '^mailto:[^\s<>"'']+$'
      or u ~  '^tel:[+0-9 ()-]{3,30}$'
      or u ~  '^#[A-Za-z0-9_-]+$'
      or u ~  '^/([^/\s<>"''][^\s<>"'']*)?$'
$$;

create function public.is_slug(s text) returns boolean
language sql immutable as $$
  select s ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(s) <= 100
$$;

-- ------------------------------------------------------------ admin_users
create table public.admin_users (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at   timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  )
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------ media_assets
-- One row per uploaded file. The object lives in bucket media-private under
-- storage_path (a server-generated uuid filename). When published, an admin
-- copies it to media-public under the same name and sets published_at.
create table public.media_assets (
  id            uuid primary key default gen_random_uuid(),
  storage_path  text not null unique
                check (storage_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png|jpg|pdf)$'),
  original_name text check (char_length(original_name) <= 255),
  mime_type     text not null check (mime_type in ('image/webp','image/png','image/jpeg','application/pdf')),
  size_bytes    integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  width         integer check (width > 0),
  height        integer check (height > 0),
  alt_text      text check (char_length(alt_text) <= 300),
  source_path   text unique,            -- original repo path, used by the idempotent migration
  published_at  timestamptz,            -- set once the object exists in media-public
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check ((mime_type = 'application/pdf') = (storage_path like '%.pdf'))
);
create index media_assets_mime_idx on public.media_assets (mime_type);
create index media_assets_created_idx on public.media_assets (created_at desc);
create index media_assets_created_by_idx on public.media_assets (created_by);

create function public.media_json(p_id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when m.id is null or m.published_at is null then null
    else jsonb_build_object('id', m.id, 'path', m.storage_path, 'alt', m.alt_text,
                            'mime', m.mime_type, 'width', m.width, 'height', m.height) end
  from (select 1) x left join public.media_assets m on m.id = p_id
$$;
revoke all on function public.media_json(uuid) from public, anon;
grant execute on function public.media_json(uuid) to authenticated;
