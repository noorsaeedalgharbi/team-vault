-- =============================================================================
-- Migration 004: Grant Table Access to Authenticated + Allow Images & Documents
-- Run this in Supabase -> SQL Editor -> New query -> Run
-- =============================================================================

-- 1. Explicit table grants (RLS policies continue to enforce per-row privacy)
REVOKE ALL ON public.profiles, public.files, public.file_shares FROM anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.files TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.file_shares TO authenticated;

-- 2. Allow safe MIME types (PDF, Images, Office docs, TXT, CSV, ZIP) in public.files
ALTER TABLE public.files
  DROP CONSTRAINT IF EXISTS files_mime_type_check;

ALTER TABLE public.files
  ADD CONSTRAINT files_mime_type_check
  CHECK (
    mime_type IN (
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv',
      'application/zip',
      'application/x-zip-compressed'
    )
  );

-- 3. Update private storage bucket allowed MIME types (remains strictly private!)
UPDATE storage.buckets
SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
    'application/zip',
    'application/x-zip-compressed'
  ]
WHERE id = 'vault-files';
