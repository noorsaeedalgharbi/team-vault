-- =============================================================================
-- Migration 001: Team Vault Initial Database Schema
-- Standards: ISO/IEC 25012, OWASP ASVS, Privacy by Design
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('student', 'admin');
  END IF;
END
$$;

-- User profiles linked 1:1 with Supabase auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 1 AND 120),
  role public.user_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower
  ON public.profiles (lower(email));

CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON public.profiles (role);

-- Uploaded PDF metadata (actual file bytes live in private storage bucket)
CREATE TABLE IF NOT EXISTS public.files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL CHECK (char_length(trim(file_name)) BETWEEN 1 AND 255),
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  mime_type TEXT NOT NULL DEFAULT 'application/pdf' CHECK (mime_type = 'application/pdf'),
  storage_path TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_files_owner_id
  ON public.files (owner_id);

CREATE INDEX IF NOT EXISTS idx_files_created_at
  ON public.files (created_at DESC);

-- Selective file share permissions
CREATE TABLE IF NOT EXISTS public.file_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  shared_with_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shared_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_file_share UNIQUE (file_id, shared_with_id)
);

CREATE INDEX IF NOT EXISTS idx_file_shares_file_id
  ON public.file_shares (file_id);

CREATE INDEX IF NOT EXISTS idx_file_shares_shared_with_id
  ON public.file_shares (shared_with_id);

-- Enforce domain invariants on shares: no self-sharing, no sharing with admin
CREATE OR REPLACE FUNCTION public.validate_file_share_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
  v_recipient_role public.user_role;
BEGIN
  SELECT owner_id INTO v_owner_id
  FROM public.files
  WHERE id = NEW.file_id;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Target file does not exist';
  END IF;

  IF NEW.shared_with_id = v_owner_id THEN
    RAISE EXCEPTION 'SELF_SHARE_NOT_ALLOWED';
  END IF;

  SELECT role INTO v_recipient_role
  FROM public.profiles
  WHERE id = NEW.shared_with_id;

  IF v_recipient_role IS NULL THEN
    RAISE EXCEPTION 'RECIPIENT_NOT_FOUND';
  END IF;

  IF v_recipient_role = 'admin' THEN
    RAISE EXCEPTION 'ADMIN_SHARE_NOT_ALLOWED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_file_share ON public.file_shares;
CREATE TRIGGER trg_validate_file_share
  BEFORE INSERT ON public.file_shares
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_file_share_integrity();

-- Automatically provision a student profile row when an auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    lower(NEW.email),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    CASE
      WHEN NEW.raw_user_meta_data ->> 'role' = 'admin' THEN 'admin'::public.user_role
      ELSE 'student'::public.user_role
    END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
