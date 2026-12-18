-- =============================================================================
-- Seed 003: Pre-provisioned Trial Accounts (Shahad, Nour, Ghadeer, Admin)
-- NOTE: In Supabase Cloud, create the 4 users via Authentication -> Users
-- (or Supabase Admin API) with the emails below and strong passwords, OR run
-- this script in Supabase SQL Editor if creating local/dev auth users.
-- =============================================================================

-- After creating the 4 users in Supabase Auth Dashboard:
-- 1. shahad@teamvault.edu  (User Metadata: {"full_name": "شهد", "role": "student"})
-- 2. noor@teamvault.edu    (User Metadata: {"full_name": "نور", "role": "student"})
-- 3. ghadeer@teamvault.edu (User Metadata: {"full_name": "غدير", "role": "student"})
-- 4. admin@teamvault.edu   (User Metadata: {"full_name": "المديرة", "role": "admin"})
--
-- The trigger `on_auth_user_created` automatically creates their `profiles` rows.
-- Run the statement below as a safety check to ensure roles and names match:

INSERT INTO public.profiles (id, email, full_name, role)
SELECT
  u.id,
  lower(u.email),
  CASE lower(u.email)
    WHEN 'shahad@teamvault.edu' THEN 'شهد'
    WHEN 'noor@teamvault.edu' THEN 'نور'
    WHEN 'ghadeer@teamvault.edu' THEN 'غدير'
    WHEN 'admin@teamvault.edu' THEN 'المديرة'
    ELSE COALESCE(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
  END,
  CASE lower(u.email)
    WHEN 'admin@teamvault.edu' THEN 'admin'::public.user_role
    ELSE 'student'::public.user_role
  END
FROM auth.users u
WHERE lower(u.email) IN (
  'shahad@teamvault.edu',
  'noor@teamvault.edu',
  'ghadeer@teamvault.edu',
  'admin@teamvault.edu'
)
ON CONFLICT (id) DO UPDATE
SET
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role;
