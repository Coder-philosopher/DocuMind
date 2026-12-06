-- ============================================================================
-- DocuMind seed / backfill
-- Run AFTER supabase_schema.sql. Safe to re-run.
-- ============================================================================

-- 1) Required application settings.
--    Change these values now or later with:
--      update app_settings set value = '...' where key = '...';
insert into app_settings (key, value)
values
  ('default_token_limit', '5000'),
  ('admin_emails', 'abdullahsknitrr@gmail.com') -- comma-separated admin emails
on conflict (key) do update
  set value = excluded.value,
      updated_at = now();

-- 2) Backfill profiles for users who signed up before the trigger existed.
insert into profiles (id, email, full_name, avatar_url)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
  coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')
from auth.users u
on conflict (id) do update set
  email = excluded.email,
  full_name = coalesce(excluded.full_name, profiles.full_name),
  avatar_url = coalesce(excluded.avatar_url, profiles.avatar_url),
  updated_at = now();

-- 3) Apply the admin allow-list from app_settings to existing profiles.
update profiles p
set is_admin = exists (
  select 1
  from unnest(
    string_to_array(
      lower(coalesce((select value from app_settings where key = 'admin_emails'), '')),
      ','
    )
  ) as admin_email
  where trim(admin_email) = lower(coalesce(p.email, ''))
)
where coalesce((select value from app_settings where key = 'admin_emails'), '') <> '';

-- 4) Keep the token limit default in sync for accounts that have not used any
--    tokens yet. Existing usage is never reset by this seed.
update profiles
set token_limit = coalesce(
  nullif((select value from app_settings where key = 'default_token_limit'), '')::bigint,
  token_limit
)
where tokens_used = 0;

-- 5) OPTIONAL: claim legacy pre-auth rows for one account.
--    Before this stage, documents/conversations had no owner. They stay global
--    (user_id is null) after the migration. If you want to attach them to your
--    own account, uncomment and replace the email below.
--
-- update documents
--   set user_id = (select id from profiles where email = 'you@example.com')
--   where user_id is null;
-- update conversations
--   set user_id = (select id from profiles where email = 'you@example.com')
--   where user_id is null;
-- update query_logs
--   set user_id = (select id from profiles where email = 'you@example.com')
--   where user_id is null;

-- 6) Friendly confirmation.
select
  'seed complete' as status,
  (select count(*) from profiles) as profiles,
  (select count(*) from documents) as documents,
  (select value from app_settings where key = 'default_token_limit') as default_token_limit;
