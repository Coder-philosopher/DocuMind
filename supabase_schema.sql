-- ============================================================================
-- DocuMind schema (multi-user / Google auth stage)
-- Safe to re-run: every statement is idempotent.
-- Run this in Supabase → SQL Editor, then run supabase_seed.sql.
-- ============================================================================

-- Enable pgvector extension
create extension if not exists vector;

-- ----------------------------------------------------------------------------
-- Core content tables
-- ----------------------------------------------------------------------------
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  file_type text not null,
  uploaded_at timestamp with time zone default now(),
  status text not null check (status in ('processing', 'ready', 'failed')),
  page_count integer
);

create table if not exists chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  content text not null,
  embedding vector(768), -- Gemini gemini-embedding-001 (outputDimensionality 768)
  page_number integer,
  chunk_index integer,
  token_count integer
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'New Conversation',
  created_at timestamp with time zone default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  citations jsonb default '[]'::jsonb, -- array of {chunk_id, snippet, page}
  grounding_score float,
  created_at timestamp with time zone default now()
);

create table if not exists eval_runs (
  id uuid primary key default gen_random_uuid(),
  run_at timestamp with time zone default now(),
  faithfulness float,
  context_precision float,
  answer_relevancy float,
  notes text
);

-- Per-query observability log (drives /dashboard and public /usage)
create table if not exists query_logs (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete set null,
  query text,
  rewritten_query text,
  latency_ms jsonb default '{}'::jsonb, -- per-stage latency breakdown
  tokens_in integer default 0,
  tokens_out integer default 0,
  rerank_fallback boolean default false,
  created_at timestamp with time zone default now()
);

-- ----------------------------------------------------------------------------
-- Accounts, quota and app settings
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  tokens_used bigint not null default 0,
  token_limit bigint not null default 5000,
  is_admin boolean not null default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists app_settings (
  key text primary key,
  value text not null,
  updated_at timestamp with time zone not null default now()
);

insert into app_settings (key, value)
values
  ('default_token_limit', '5000'),
  ('admin_emails', 'abdullahsknitrr@gmail.com')
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- Per-user ownership columns (legacy rows stay NULL = shared/global)
-- ----------------------------------------------------------------------------
alter table documents add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table conversations add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table query_logs add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table eval_runs add column if not exists user_id uuid references auth.users(id) on delete set null;

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
create index if not exists chunks_embedding_hnsw_idx on chunks using hnsw (embedding vector_cosine_ops);

alter table chunks add column if not exists fts tsvector generated always as (to_tsvector('english', content)) stored;
create index if not exists chunks_fts_gin_idx on chunks using gin (fts);

create index if not exists documents_user_id_idx on documents(user_id);
create index if not exists documents_uploaded_at_idx on documents(uploaded_at desc);
create index if not exists conversations_user_id_idx on conversations(user_id);
create index if not exists query_logs_user_id_idx on query_logs(user_id);
create index if not exists query_logs_created_at_idx on query_logs(created_at desc);
create index if not exists profiles_email_idx on profiles(email);

-- ----------------------------------------------------------------------------
-- New-user trigger: create a profile with the default token budget
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_limit bigint := 5000;
  admins text := '';
begin
  select coalesce(nullif(value, '')::bigint, 5000)
    into default_limit
    from public.app_settings
    where key = 'default_token_limit';

  select coalesce(value, '')
    into admins
    from public.app_settings
    where key = 'admin_emails';

  insert into public.profiles (
    id, email, full_name, avatar_url, token_limit, is_admin
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    coalesce(default_limit, 5000),
    exists (
      select 1
      from unnest(string_to_array(lower(coalesce(admins, '')), ',')) as admin_email
      where trim(admin_email) = lower(coalesce(new.email, ''))
    )
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, profiles.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Quota helpers (atomic where possible)
-- ----------------------------------------------------------------------------
create or replace function public.check_quota(uid uuid)
returns table (
  allowed boolean,
  tokens_used bigint,
  token_limit bigint,
  remaining bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  used bigint;
  lim bigint;
begin
  select p.tokens_used, p.token_limit into used, lim
  from public.profiles p
  where p.id = uid;

  if not found then
    insert into public.profiles (id) values (uid)
    on conflict (id) do nothing;

    select p.tokens_used, p.token_limit into used, lim
    from public.profiles p
    where p.id = uid;
  end if;

  used := coalesce(used, 0);
  lim := coalesce(lim, 5000);

  return query
    select (used < lim), used, lim, greatest(lim - used, 0);
end;
$$;

create or replace function public.consume_tokens(uid uuid, amount bigint)
returns table (tokens_used bigint, token_limit bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (uid)
  on conflict (id) do nothing;

  update public.profiles p
  set tokens_used = p.tokens_used + greatest(coalesce(amount, 0), 0),
      updated_at = now()
  where p.id = uid
  returning p.tokens_used, p.token_limit
  into tokens_used, token_limit;

  return next;
end;
$$;

-- Public aggregate for /usage (no emails, queries or document names)
create or replace function public.public_usage()
returns table (
  total_tokens bigint,
  total_tokens_in bigint,
  total_tokens_out bigint,
  total_queries bigint,
  total_users bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select sum(coalesce(tokens_in, 0) + coalesce(tokens_out, 0)) from query_logs), 0)::bigint as total_tokens,
    coalesce((select sum(coalesce(tokens_in, 0)) from query_logs), 0)::bigint as total_tokens_in,
    coalesce((select sum(coalesce(tokens_out, 0)) from query_logs), 0)::bigint as total_tokens_out,
    (select count(*) from query_logs)::bigint as total_queries,
    (select count(*) from profiles)::bigint as total_users;
$$;

-- ----------------------------------------------------------------------------
-- Retrieval RPCs — now optionally scoped to one user's documents
-- ----------------------------------------------------------------------------
drop function if exists public.vector_search(vector, int, float);

create or replace function public.vector_search(
  query_embedding vector(768),
  match_count int default 20,
  min_similarity float default 0.0,
  filter_user_id uuid default null
) returns table (
  id uuid,
  document_id uuid,
  content text,
  page_number int,
  chunk_index int,
  similarity float
) language sql stable as $$
  select
    chunks.id,
    chunks.document_id,
    chunks.content,
    chunks.page_number,
    chunks.chunk_index,
    1 - (chunks.embedding <=> query_embedding) as similarity
  from chunks
  join documents on documents.id = chunks.document_id
  where 1 - (chunks.embedding <=> query_embedding) >= min_similarity
    and (filter_user_id is null or documents.user_id = filter_user_id)
  order by chunks.embedding <=> query_embedding
  limit match_count;
$$;

drop function if exists public.full_text_search(text, int);

create or replace function public.full_text_search(
  query_text text,
  match_count int default 20,
  filter_user_id uuid default null
) returns table (
  id uuid,
  document_id uuid,
  content text,
  page_number int,
  chunk_index int,
  similarity float
) language sql stable as $$
  select
    chunks.id,
    chunks.document_id,
    chunks.content,
    chunks.page_number,
    chunks.chunk_index,
    ts_rank_cd(chunks.fts, plainto_tsquery('english', query_text)) as similarity
  from chunks
  join documents on documents.id = chunks.document_id
  where chunks.fts @@ plainto_tsquery('english', query_text)
    and (filter_user_id is null or documents.user_id = filter_user_id)
  order by similarity desc
  limit match_count;
$$;

revoke all on function public.vector_search(vector, int, float, uuid) from public, anon, authenticated;
revoke all on function public.full_text_search(text, int, uuid) from public, anon, authenticated;
revoke all on function public.check_quota(uuid) from public, anon, authenticated;
revoke all on function public.consume_tokens(uuid, bigint) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.vector_search(vector, int, float, uuid) to service_role;
grant execute on function public.full_text_search(text, int, uuid) to service_role;
grant execute on function public.check_quota(uuid) to service_role;
grant execute on function public.consume_tokens(uuid, bigint) to service_role;
grant execute on function public.public_usage() to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- The app talks to Supabase with the service-role key from Route Handlers,
-- which bypasses RLS. These policies protect direct anon/authenticated access.
-- ----------------------------------------------------------------------------
alter table documents enable row level security;
alter table chunks enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table query_logs enable row level security;
alter table profiles enable row level security;
alter table eval_runs enable row level security;
alter table app_settings enable row level security;

drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles
  for select using (auth.uid() = id);

-- Profiles are read-only for the owning user. All writes go through the
-- service-role API so a user cannot reset their own token counter.
drop policy if exists "profiles_update_own" on profiles;

drop policy if exists "documents_select_own" on documents;
create policy "documents_select_own" on documents
  for select using (auth.uid() = user_id);

-- Mutations are performed by the service-role API, not the browser client.
drop policy if exists "documents_insert_own" on documents;
drop policy if exists "documents_update_own" on documents;
drop policy if exists "documents_delete_own" on documents;

drop policy if exists "chunks_select_own" on chunks;
create policy "chunks_select_own" on chunks
  for select using (
    exists (
      select 1 from documents d
      where d.id = chunks.document_id and d.user_id = auth.uid()
    )
  );

drop policy if exists "conversations_select_own" on conversations;
create policy "conversations_select_own" on conversations
  for select using (auth.uid() = user_id);

-- Mutations are performed by the service-role API, not the browser client.
drop policy if exists "conversations_insert_own" on conversations;
drop policy if exists "conversations_delete_own" on conversations;

drop policy if exists "messages_select_own" on messages;
create policy "messages_select_own" on messages
  for select using (
    exists (
      select 1 from conversations c
      where c.id = messages.conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "query_logs_select_own" on query_logs;
create policy "query_logs_select_own" on query_logs
  for select using (auth.uid() = user_id);
