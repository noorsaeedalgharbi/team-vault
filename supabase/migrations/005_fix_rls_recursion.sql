-- =============================================================================
-- Migration 005: Fix Mutual RLS Infinite Recursion (42P17 -> HTTP 500 / 400)
-- Run this ONCE in Supabase -> SQL Editor -> New query -> Run
-- =============================================================================

-- 1. Non-recursive SECURITY DEFINER helper functions
CREATE OR REPLACE FUNCTION public.is_student_user()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'student'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_file_owner(p_file_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.files
    WHERE id = p_file_id AND owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_active_share(p_file_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.file_shares
    WHERE file_id = p_file_id AND shared_with_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_storage_share(p_storage_path TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.files f
    JOIN public.file_shares fs ON fs.file_id = f.id
    WHERE f.storage_path = p_storage_path
      AND fs.shared_with_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_profile_visible_via_share(p_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.file_shares fs
    JOIN public.files f ON f.id = fs.file_id
    WHERE (f.owner_id = auth.uid() AND fs.shared_with_id = p_profile_id)
       OR (fs.shared_with_id = auth.uid() AND f.owner_id = p_profile_id)
  );
$$;

REVOKE ALL ON FUNCTION public.is_student_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_file_owner(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_active_share(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_storage_share(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_profile_visible_via_share(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_student_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_file_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_share(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_storage_share(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_profile_visible_via_share(UUID) TO authenticated;

-- 2. Replace recursive policies with clean helper-backed policies
DROP POLICY IF EXISTS profiles_select_self_or_shared ON public.profiles;
CREATE POLICY profiles_select_self_or_shared
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_profile_visible_via_share(profiles.id)
  );

DROP POLICY IF EXISTS files_select_owner_or_shared ON public.files;
CREATE POLICY files_select_owner_or_shared
  ON public.files
  FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.has_active_share(files.id)
  );

DROP POLICY IF EXISTS files_insert_student_owner ON public.files;
CREATE POLICY files_insert_student_owner
  ON public.files
  FOR INSERT
  TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND public.is_student_user()
  );

DROP POLICY IF EXISTS file_shares_select_involved ON public.file_shares;
CREATE POLICY file_shares_select_involved
  ON public.file_shares
  FOR SELECT
  TO authenticated
  USING (
    shared_with_id = auth.uid()
    OR public.is_file_owner(file_shares.file_id)
  );

DROP POLICY IF EXISTS file_shares_insert_owner_only ON public.file_shares;
CREATE POLICY file_shares_insert_owner_only
  ON public.file_shares
  FOR INSERT
  TO authenticated
  WITH CHECK (
    shared_by_id = auth.uid()
    AND public.is_file_owner(file_shares.file_id)
  );

DROP POLICY IF EXISTS file_shares_delete_owner_only ON public.file_shares;
CREATE POLICY file_shares_delete_owner_only
  ON public.file_shares
  FOR DELETE
  TO authenticated
  USING (public.is_file_owner(file_shares.file_id));

DROP POLICY IF EXISTS storage_upload_owner_pdf ON storage.objects;
CREATE POLICY storage_upload_owner_pdf
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vault-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_student_user()
  );

DROP POLICY IF EXISTS storage_read_owner_or_shared ON storage.objects;
CREATE POLICY storage_read_owner_or_shared
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'vault-files'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_storage_share(storage.objects.name)
    )
  );

NOTIFY pgrst, 'reload schema';
