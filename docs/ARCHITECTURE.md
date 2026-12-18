# System Architecture and API Contracts — Team Vault

## 1. Architectural Overview
Team Vault follows a three-tier Cloud-Native Jamstack architecture:
1. Presentation Tier (React 19 + TypeScript + Vite + Tailwind CSS v4) hosted on Netlify Edge CDN with strict security headers and HTTPS.
2. Identity, Metadata, and Policy Tier (Supabase Auth + PostgreSQL 15+ with Row Level Security and `SECURITY DEFINER` RPCs).
3. Private Object Storage Tier (Supabase Private Bucket `vault-files`) accessible solely via short-lived signed URLs after RLS authorization.

## 2. Entity-Relationship Model

- `auth.users` (1) ---> (1) `public.profiles` (`id`, `email`, `full_name`, `role`, `created_at`)
- `public.profiles` (1) ---> (N) `public.files` (`id`, `owner_id`, `file_name`, `size_bytes`, `mime_type`, `storage_path`, `created_at`)
- `public.files` (1) ---> (N) `public.file_shares` (`id`, `file_id`, `shared_with_id`, `shared_by_id`, `created_at`)
- `public.profiles` (1) ---> (N) `public.file_shares` (`shared_with_id`)

Unique Constraint: `uq_file_share (file_id, shared_with_id)` prevents duplicate share entries.
Trigger Constraint: `trg_validate_file_share` blocks self-sharing and blocks sharing with `admin` accounts.

## 3. Data Flow and Authorization Boundaries

1. Upload Flow:
   - Client validates `.pdf` extension, `application/pdf` MIME type, `%PDF-` magic header, and size <= 10 MB.
   - Client uploads binary object to `vault-files/<owner_uuid>/<file_uuid>.pdf`.
   - Storage RLS verifies `(storage.foldername(name))[1] = auth.uid()::text` and student role.
   - Client inserts metadata row into `public.files`. If DB insert fails, compensating rollback deletes the uploaded storage object.
2. Selective Share and Revocation Flow:
   - Owner calls RPC `share_file_by_email(p_file_id, p_recipient_email)`.
   - RPC verifies `files.owner_id = auth.uid()`, resolves recipient email server-side, blocks self-share and admin recipients, and inserts into `file_shares`.
   - Revocation executes `DELETE FROM public.file_shares WHERE id = <share_id>`, governed by RLS requiring file ownership.
3. Protected Download Flow:
   - User requests download for `file_id`.
   - Query against `public.files` succeeds only if `owner_id = auth.uid()` or active `file_shares` row exists.
   - Storage service generates a short-lived signed URL (default 60 seconds) governed by `storage.objects` SELECT policy.
   - Unauthorized or revoked users receive empty query results / HTTP 403 rejection.
4. Privacy-Preserving Admin Flow:
   - Admin calls RPC `get_admin_dashboard_summary()`.
   - RPC verifies caller `role = 'admin'` and returns aggregated `account_id`, `full_name`, `email`, `file_count`, `total_bytes` only.
   - Admin role has zero `SELECT` privileges on `public.files` and `storage.objects`.

## 4. API and RPC Contract Summary

| Operation | Transport / Method | Authorization Rule | Output / Error Codes |
|---|---|---|---|
| Sign In | Supabase Auth `signInWithPassword` | Valid email and password | Session JWT + `UserProfile` / `INVALID_CREDENTIALS` |
| List My Files | PostgREST `GET /rest/v1/files` | `owner_id = auth.uid()` | `VaultFile[]` |
| Upload PDF | Storage `POST` + DB `INSERT` | Student role + folder matches `auth.uid()` | `VaultFile` / `INVALID_FILE`, `FORBIDDEN` |
| Download PDF | DB check + Storage `createSignedUrl` | Owner or active `file_shares` row | 60s Signed URL / `FORBIDDEN` |
| Share File | PostgreSQL RPC `share_file_by_email` | Owner of `p_file_id` | `FileRecipient` / `USER_NOT_FOUND`, `SELF_SHARE_NOT_ALLOWED`, `ADMIN_SHARE_NOT_ALLOWED`, `ALREADY_SHARED` |
| Revoke Share | PostgREST `DELETE /rest/v1/file_shares` | Owner of parent file | `204 No Content` / `FORBIDDEN` |
| Admin Summary | PostgreSQL RPC `get_admin_dashboard_summary` | Caller `role = 'admin'` | `AdminAccountSummary[]` (no filenames) / `42501` |
