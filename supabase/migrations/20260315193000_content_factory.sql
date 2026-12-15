-- Content Factory: sync workspace + queue (solo server con service_role)

create table if not exists public.cf_workspace (
  workspace_id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.cf_queue_item (
  id uuid primary key,
  workspace_id text not null default 'main',
  brand text not null,
  title text not null,
  topic text not null,
  video_url text not null,
  status text not null default 'in_coda',
  post_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cf_queue_item_ws_brand_created
  on public.cf_queue_item (workspace_id, brand, created_at);

create table if not exists public.cf_avatar_job (
  id uuid primary key,
  workspace_id text not null default 'main',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists cf_avatar_job_ws on public.cf_avatar_job (workspace_id, updated_at desc);

alter table public.cf_avatar_job enable row level security;

alter table public.cf_workspace enable row level security;
alter table public.cf_queue_item enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'content-factory',
  'content-factory',
  true,
  524288000,
  array['video/mp4', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set public = excluded.public;

drop policy if exists cf_storage_public_read on storage.objects;
create policy cf_storage_public_read
  on storage.objects
  for select
  using (bucket_id = 'content-factory');