-- 0002 content tables (working / draft state). Public never reads these
-- directly; see 0004 for snapshots.
-- Lifecycle columns: status ('draft'|'published'|'archived') where a record
-- has an editorial lifecycle, `visible` for simple list items.

-- -------------------------------------------------------------- settings
create table public.site_settings (
  id                boolean primary key default true check (id),
  site_name         text check (char_length(site_name) <= 100),
  logo_media_id     uuid references public.media_assets (id),
  footer_text       text check (char_length(footer_text) <= 500),
  copyright_holder  text check (char_length(copyright_holder) <= 150),
  default_theme     text not null default 'dark' check (default_theme in ('dark','light')),
  default_language  text not null default 'vi' check (default_language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  contact_email_to  text check (contact_email_to ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  updated_at        timestamptz not null default now()
);

create table public.site_sections (
  key             text primary key check (key in
                    ('hero','about','skills','projects','ai_automation','timeline','contact')),
  anchor_id       text not null check (anchor_id ~ '^[a-z][a-z0-9_-]*$'),
  nav_label       text check (char_length(nav_label) <= 60),
  title_prefix    text check (char_length(title_prefix) <= 100),
  title_highlight text check (char_length(title_highlight) <= 100),
  visible         boolean not null default true,
  sort_order      integer not null default 0 check (sort_order >= 0),
  updated_at      timestamptz not null default now()
);

create table public.seo_settings (
  id                boolean primary key default true check (id),
  site_title        text check (char_length(site_title) <= 70),
  meta_description  text check (char_length(meta_description) <= 320),
  author            text check (char_length(author) <= 100),
  canonical_url     text check (public.is_http_url(canonical_url)),
  og_title          text check (char_length(og_title) <= 95),
  og_description    text check (char_length(og_description) <= 300),
  og_image_media_id uuid references public.media_assets (id),
  twitter_card      text not null default 'summary_large_image'
                      check (twitter_card in ('summary','summary_large_image')),
  twitter_handle    text check (twitter_handle ~ '^@?[A-Za-z0-9_]{1,15}$'),
  favicon_media_id  uuid references public.media_assets (id),
  robots_index      boolean not null default true,
  robots_follow     boolean not null default true,
  updated_at        timestamptz not null default now()
);

create table public.seo_pages (
  id                uuid primary key default gen_random_uuid(),
  page_key          text not null unique check (public.is_slug(page_key)),
  title             text check (char_length(title) <= 70),
  description       text check (char_length(description) <= 320),
  og_image_media_id uuid references public.media_assets (id),
  robots_index      boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- --------------------------------------------------------------- profile
create table public.resumes (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 150),
  language     text not null check (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  version      integer not null default 1 check (version > 0),
  media_id     uuid not null references public.media_assets (id),
  is_active    boolean not null default false,
  uploaded_at  timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (language, version)
);
-- at most one active resume per language
create unique index resumes_one_active_per_language on public.resumes (language) where is_active;

create table public.profiles (
  id                    boolean primary key default true check (id),
  full_name             text check (char_length(full_name) <= 120),
  display_name          text check (char_length(display_name) <= 120),
  headline              text check (char_length(headline) <= 150),
  intro                 text check (char_length(intro) <= 1500),
  summary               text check (char_length(summary) <= 5000),
  avatar_media_id       uuid references public.media_assets (id),
  cover_media_id        uuid references public.media_assets (id),
  location              text check (char_length(location) <= 120),
  years_experience      text check (char_length(years_experience) <= 30),
  availability_status   text check (availability_status in ('available','open_to_offers','busy','unavailable')),
  availability_message  text check (char_length(availability_message) <= 200),
  primary_cta_label     text check (char_length(primary_cta_label) <= 60),
  primary_cta_url       text check (public.is_safe_link(primary_cta_url)),
  secondary_cta_label   text check (char_length(secondary_cta_label) <= 60),
  secondary_cta_url     text check (public.is_safe_link(secondary_cta_url)),
  resume_id             uuid references public.resumes (id),
  contact_email         text check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                 text check (phone ~ '^[+0-9 ()-]{6,30}$'),
  updated_at            timestamptz not null default now()
);

create table public.profile_titles (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 120),
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.about_sections (
  id                boolean primary key default true check (id),
  heading           text check (char_length(heading) <= 150),
  heading_highlight text check (char_length(heading_highlight) <= 150),
  subtitle          text check (char_length(subtitle) <= 300),
  biography         text check (char_length(biography) <= 10000),  -- restricted markdown, sanitised on render
  summary           text check (char_length(summary) <= 5000),
  career_objectives text check (char_length(career_objectives) <= 5000),
  highlights        text check (char_length(highlights) <= 5000),
  image_media_id    uuid references public.media_assets (id),
  updated_at        timestamptz not null default now()
);

create table public.achievements (
  id          uuid primary key default gen_random_uuid(),
  label       text not null check (char_length(label) between 1 and 100),
  value       text not null check (char_length(value) between 1 and 30),
  icon        text check (icon ~ '^[a-z0-9-]{1,50}$'),
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.social_links (
  id          uuid primary key default gen_random_uuid(),
  platform    text not null check (char_length(platform) between 1 and 50),
  icon        text check (icon ~ '^[a-z0-9-]{1,50}$'),
  url         text not null check (public.is_http_url(url)),
  show_in_hero    boolean not null default true,
  show_in_contact boolean not null default true,
  show_in_footer  boolean not null default true,
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- skills
create table public.skill_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  slug        text not null unique check (public.is_slug(slug)),
  description text check (char_length(description) <= 500),
  icon        text check (icon ~ '^[a-z0-9-]{1,50}$'),
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.skills (
  id                 uuid primary key default gen_random_uuid(),
  category_id        uuid not null references public.skill_categories (id) on delete restrict,
  name               text not null check (char_length(name) between 1 and 80),
  slug               text not null unique check (public.is_slug(slug)),
  icon               text check (icon ~ '^[a-z0-9-]{1,50}$'),
  icon_media_id      uuid references public.media_assets (id),
  icon_dark_media_id uuid references public.media_assets (id),
  description        text check (char_length(description) <= 500),
  docs_url           text check (public.is_http_url(docs_url)),
  featured           boolean not null default false,
  sort_order         integer not null default 0 check (sort_order >= 0),
  visible            boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index skills_category_idx on public.skills (category_id, sort_order);
create index skills_icon_media_idx on public.skills (icon_media_id);
create index skills_icon_dark_media_idx on public.skills (icon_dark_media_id);

create table public.technologies (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  slug       text not null unique check (public.is_slug(slug)),
  skill_id   uuid references public.skills (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index technologies_name_ci on public.technologies (lower(name));
create index technologies_skill_idx on public.technologies (skill_id);

-- ------------------------------------------------ experience / education
create table public.experiences (
  id               uuid primary key default gen_random_uuid(),
  company          text not null check (char_length(company) between 1 and 150),
  company_logo_media_id uuid references public.media_assets (id),
  position         text not null check (char_length(position) between 1 and 150),
  employment_type  text check (employment_type in
                     ('full_time','part_time','contract','freelance','internship','workshop','other')),
  location         text check (char_length(location) <= 120),
  start_date       date not null,
  end_date         date,
  is_current       boolean not null default false,
  company_url      text check (public.is_http_url(company_url)),
  description      text check (char_length(description) <= 5000),
  sort_order       integer not null default 0 check (sort_order >= 0),
  status           text not null default 'draft' check (status in ('draft','published','archived')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- currently working => no end date; otherwise end >= start
  constraint experiences_dates check (
    (is_current and end_date is null) or (not is_current and end_date is not null and end_date >= start_date)
  )
);
create index experiences_order_idx on public.experiences (status, start_date desc);
create index experiences_logo_idx on public.experiences (company_logo_media_id);

create table public.experience_items (
  id             uuid primary key default gen_random_uuid(),
  experience_id  uuid not null references public.experiences (id) on delete cascade,
  kind           text not null check (kind in ('responsibility','achievement')),
  body           text not null check (char_length(body) between 1 and 1000),
  sort_order     integer not null default 0 check (sort_order >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index experience_items_exp_idx on public.experience_items (experience_id, kind, sort_order);

create table public.experience_technologies (
  experience_id  uuid not null references public.experiences (id) on delete cascade,
  technology_id  uuid not null references public.technologies (id) on delete cascade,
  sort_order     integer not null default 0 check (sort_order >= 0),
  primary key (experience_id, technology_id)
);
create index experience_technologies_tech_idx on public.experience_technologies (technology_id);

create table public.education (
  id          uuid primary key default gen_random_uuid(),
  institution text not null check (char_length(institution) between 1 and 200),
  logo_media_id uuid references public.media_assets (id),
  degree      text check (char_length(degree) <= 150),
  major       text check (char_length(major) <= 150),
  gpa         text check (char_length(gpa) <= 20),
  start_date  date,
  end_date    date,
  description text check (char_length(description) <= 3000),
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint education_dates check (end_date is null or start_date is null or end_date >= start_date)
);
create index education_logo_idx on public.education (logo_media_id);
create index education_sort_idx on public.education (sort_order);

create table public.awards (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  issuer      text check (char_length(issuer) <= 200),
  awarded_on  date,
  end_date    date,
  description text check (char_length(description) <= 3000),
  sort_order  integer not null default 0 check (sort_order >= 0),
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint awards_dates check (end_date is null or awarded_on is null or end_date >= awarded_on)
);

create table public.certificates (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 1 and 200),
  issuer          text not null check (char_length(issuer) between 1 and 200),
  issue_date      date,
  expiration_date date,
  credential_id   text check (char_length(credential_id) <= 150),
  verify_url      text check (public.is_http_url(verify_url)),
  media_id        uuid references public.media_assets (id),
  sort_order      integer not null default 0 check (sort_order >= 0),
  visible         boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint certificates_dates check (expiration_date is null or issue_date is null or expiration_date >= issue_date)
);
create index certificates_media_idx on public.certificates (media_id);

-- -------------------------------------------------------------- projects
create table public.project_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  slug        text not null unique check (public.is_slug(slug)),
  sort_order  integer not null default 0 check (sort_order >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.projects (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (public.is_slug(slug)),
  title              text not null check (char_length(title) between 1 and 200),
  short_description  text check (char_length(short_description) <= 1000),
  full_description   text check (char_length(full_description) <= 20000),
  category_id        uuid references public.project_categories (id) on delete set null,
  project_type       text check (project_type in ('personal','client','company','internal','open_source','competition')),
  project_status     text check (project_status in ('planned','in_progress','completed','maintained')),
  client             text check (char_length(client) <= 150),
  start_date         date,
  end_date           date,
  thumbnail_media_id uuid references public.media_assets (id),
  cover_media_id     uuid references public.media_assets (id),
  video_url          text check (public.is_http_url(video_url)),
  live_url           text check (public.is_http_url(live_url)),
  repo_url           text check (public.is_http_url(repo_url)),
  demo_url           text check (public.is_http_url(demo_url)),
  docs_url           text check (public.is_http_url(docs_url)),
  hide_repo_link     boolean not null default false,
  architecture       text check (char_length(architecture) <= 10000),
  featured           boolean not null default false,
  sort_order         integer not null default 0 check (sort_order >= 0),
  status             text not null default 'draft' check (status in ('draft','published','archived')),
  published_at       timestamptz,
  seo_title          text check (char_length(seo_title) <= 70),
  seo_description    text check (char_length(seo_description) <= 320),
  search             tsvector generated always as (
                       to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(short_description,''))
                     ) stored,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint projects_dates check (end_date is null or start_date is null or end_date >= start_date),
  constraint projects_published_at check (status <> 'published' or published_at is not null)
);
create index projects_list_idx on public.projects (status, sort_order);
create index projects_category_idx on public.projects (category_id);
create index projects_search_idx on public.projects using gin (search);
create index projects_thumb_idx on public.projects (thumbnail_media_id);
create index projects_cover_idx on public.projects (cover_media_id);

create table public.project_roles (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  role        text not null check (char_length(role) between 1 and 100),
  sort_order  integer not null default 0 check (sort_order >= 0),
  unique (project_id, role)
);

create table public.project_technologies (
  project_id     uuid not null references public.projects (id) on delete cascade,
  technology_id  uuid not null references public.technologies (id) on delete cascade,
  sort_order     integer not null default 0 check (sort_order >= 0),
  primary key (project_id, technology_id)
);
create index project_technologies_tech_idx on public.project_technologies (technology_id);

create table public.project_media (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  media_id    uuid not null references public.media_assets (id),
  alt_text    text check (char_length(alt_text) <= 300),
  sort_order  integer not null default 0 check (sort_order >= 0),
  unique (project_id, media_id)
);
create index project_media_media_idx on public.project_media (media_id);

create table public.project_items (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  kind        text not null check (kind in ('feature','responsibility','challenge','solution','result')),
  body        text not null check (char_length(body) between 1 and 2000),
  sort_order  integer not null default 0 check (sort_order >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index project_items_project_idx on public.project_items (project_id, kind, sort_order);

-- ------------------------------------------------------ AI & Automation
create table public.ai_capabilities (
  id                      uuid primary key default gen_random_uuid(),
  slug                    text not null unique check (public.is_slug(slug)),
  title                   text not null check (char_length(title) between 1 and 200),
  category                text not null check (category in
                            ('ai_agent','workflow_automation','llm_integration','prompt_engineering',
                             'context_engineering','local_llm','business_solution')),
  description             text check (char_length(description) <= 5000),
  business_problem        text check (char_length(business_problem) <= 5000),
  solution                text check (char_length(solution) <= 5000),
  workflow_architecture   text check (char_length(workflow_architecture) <= 10000),
  ai_models               text[] not null default '{}' check (cardinality(ai_models) <= 30),
  integrations            text[] not null default '{}' check (cardinality(integrations) <= 30),
  automation_capabilities text[] not null default '{}' check (cardinality(automation_capabilities) <= 30),
  business_impact         text check (char_length(business_impact) <= 5000),  -- nullable on purpose: never invented
  demo_url                text check (public.is_http_url(demo_url)),
  related_project_id      uuid references public.projects (id) on delete set null,
  sort_order              integer not null default 0 check (sort_order >= 0),
  status                  text not null default 'draft' check (status in ('draft','published','archived')),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index ai_capabilities_list_idx on public.ai_capabilities (status, sort_order);
create index ai_capabilities_project_idx on public.ai_capabilities (related_project_id);

create table public.ai_capability_technologies (
  ai_capability_id uuid not null references public.ai_capabilities (id) on delete cascade,
  technology_id    uuid not null references public.technologies (id) on delete cascade,
  sort_order       integer not null default 0 check (sort_order >= 0),
  primary key (ai_capability_id, technology_id)
);
create index ai_capability_technologies_tech_idx on public.ai_capability_technologies (technology_id);

create table public.ai_capability_media (
  id               uuid primary key default gen_random_uuid(),
  ai_capability_id uuid not null references public.ai_capabilities (id) on delete cascade,
  media_id         uuid not null references public.media_assets (id),
  alt_text         text check (char_length(alt_text) <= 300),
  sort_order       integer not null default 0 check (sort_order >= 0),
  unique (ai_capability_id, media_id)
);
create index ai_capability_media_media_idx on public.ai_capability_media (media_id);

-- ------------------------------------- remaining FK indexes on media refs
create index profiles_avatar_idx on public.profiles (avatar_media_id);
create index profiles_cover_idx on public.profiles (cover_media_id);
create index profiles_resume_idx on public.profiles (resume_id);
create index resumes_media_idx on public.resumes (media_id);
create index about_image_idx on public.about_sections (image_media_id);
create index site_settings_logo_idx on public.site_settings (logo_media_id);
create index seo_settings_og_idx on public.seo_settings (og_image_media_id);
create index seo_settings_fav_idx on public.seo_settings (favicon_media_id);
create index seo_pages_og_idx on public.seo_pages (og_image_media_id);
