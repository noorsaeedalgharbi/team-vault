-- =============================================================================
-- Migration 002: Row Level Security (RLS), Private Storage, and Privacy RPCs
-- Standards: OWASP ASVS, OWASP API Top 10 (API1 BOLA, API3 BOPLA, API5 BFLA)
-- =============================================================================

REVOKE ALL ON public.profiles, public.files, public.file_shares FROM anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.files TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.file_shares TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_shares ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 1. PROFILES RLS
-- Users read their own profile or profiles linked via an active file share.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_self_or_shared ON public.profiles;
CREATE POLICY profiles_select_self_or_shared
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.file_shares fs
      JOIN public.files f ON f.id = fs.file_id
      WHERE (f.owner_id = auth.uid() AND fs.shared_with_id = profiles.id)
         OR (fs.shared_with_id = auth.uid() AND f.owner_id = profiles.id)
    )
  );

-- -----------------------------------------------------------------------------
-- 2. FILES RLS
-- Only the owner or a user with an active share can read file metadata.
-- Admin has NO direct SELECT access to files (Privacy by Design).
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS files_select_owner_or_shared ON public.files;
CREATE POLICY files_select_owner_or_shared
  ON public.files
  FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.file_shares fs
      WHERE fs.file_id = files.id
        AND fs.shared_with_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS files_insert_student_owner ON public.files;
CREATE POLICY files_insert_student_owner
  ON public.files
  FOR INSERT
  TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'student'
    )
  );

DROP POLICY IF EXISTS files_delete_owner_only ON public.files;
CREATE POLICY files_delete_owner_only
  ON public.files
  FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 3. FILE SHARES RLS
-- Recipients can view shares addressed to them; owners can view/create/revoke.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS file_shares_select_involved ON public.file_shares;
CREATE POLICY file_shares_select_involved
  ON public.file_shares
  FOR SELECT
  TO authenticated
  USING (
    shared_with_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.files f
      WHERE f.id = file_shares.file_id AND f.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS file_shares_insert_owner_only ON public.file_shares;
CREATE POLICY file_shares_insert_owner_only
  ON public.file_shares
  FOR INSERT
  TO authenticated
  WITH CHECK (
    shared_by_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.files f
      WHERE f.id = file_shares.file_id AND f.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS file_shares_delete_owner_only ON public.file_shares;
CREATE POLICY file_shares_delete_owner_only
  ON public.file_shares
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.files f
      WHERE f.id = file_shares.file_id AND f.owner_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 4. PRIVATE STORAGE BUCKET AND OBJECT POLICIES
-- Bucket is strictly private (public = false) and restricted to PDFs <= 10 MB.
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vault-files',
  'vault-files',
  false,
  10485760,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['application/pdf'];

DROP POLICY IF EXISTS storage_upload_owner_pdf ON storage.objects;
CREATE POLICY storage_upload_owner_pdf
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vault-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'student'
    )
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
      OR EXISTS (
        SELECT 1
        FROM public.files f
        JOIN public.file_shares fs ON fs.file_id = f.id
        WHERE f.storage_path = storage.objects.name
          AND fs.shared_with_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS storage_delete_owner_only ON storage.objects;
CREATE POLICY storage_delete_owner_only
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vault-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- -----------------------------------------------------------------------------
-- 5. SECURE RPCs
-- -----------------------------------------------------------------------------

-- RPC: Share file by email (verifies ownership, avoids leaking user directory)
CREATE OR REPLACE FUNCTION public.share_file_by_email(
  p_file_id UUID,
  p_recipient_email TEXT
)
RETURNS TABLE (
  share_id UUID,
  recipient_id UUID,
  recipient_name TEXT,
  recipient_email TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
  v_recipient RECORD;
  v_share_id UUID;
  v_created_at TIMESTAMPTZ;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '28000';
  END IF;

  SELECT owner_id INTO v_owner_id
  FROM public.files
  WHERE id = p_file_id;

  IF v_owner_id IS NULL OR v_owner_id <> auth.uid() THEN
    RAISE EXCEPTION 'FORBIDDEN_FILE_ACCESS' USING ERRCODE = '42501';
  END IF;

  SELECT id, full_name, email, role
  INTO v_recipient
  FROM public.profiles
  WHERE lower(email) = lower(trim(p_recipient_email));

  IF v_recipient.id IS NULL THEN
    RAISE EXCEPTION 'USER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_recipient.id = auth.uid() THEN
    RAISE EXCEPTION 'SELF_SHARE_NOT_ALLOWED' USING ERRCODE = 'P0001';
  END IF;

  IF v_recipient.role = 'admin' THEN
    RAISE EXCEPTION 'ADMIN_SHARE_NOT_ALLOWED' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.file_shares (file_id, shared_with_id, shared_by_id)
  VALUES (p_file_id, v_recipient.id, auth.uid())
  RETURNING id, public.file_shares.created_at INTO v_share_id, v_created_at;

  RETURN QUERY
  SELECT v_share_id, v_recipient.id, v_recipient.full_name, v_recipient.email, v_created_at;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'ALREADY_SHARED' USING ERRCODE = '23505';
END;
$$;

REVOKE ALL ON FUNCTION public.share_file_by_email(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.share_file_by_email(UUID, TEXT) TO authenticated;

-- RPC: Admin-only aggregated storage summary (NEVER returns filenames or paths)
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_summary()
RETURNS TABLE (
  account_id UUID,
  full_name TEXT,
  email TEXT,
  file_count BIGINT,
  total_bytes BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '28000';
  END IF;

  SELECT (role = 'admin') INTO v_is_admin
  FROM public.profiles
  WHERE id = auth.uid();

  IF COALESCE(v_is_admin, false) = false THEN
    RAISE EXCEPTION 'ADMIN_ONLY_ACCESS' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    p.id AS account_id,
    p.full_name,
    p.email,
    COUNT(f.id)::BIGINT AS file_count,
    COALESCE(SUM(f.size_bytes), 0)::BIGINT AS total_bytes
  FROM public.profiles p
  LEFT JOIN public.files f ON f.owner_id = p.id
  WHERE p.role = 'student'
  GROUP BY p.id, p.full_name, p.email
  ORDER BY total_bytes DESC, p.full_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_summary() TO authenticated;
