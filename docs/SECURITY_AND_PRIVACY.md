# Security Assessment and Privacy Controls — Team Vault

Standards Reference: OWASP ASVS v4.0.3, OWASP API Security Top 10 (2023), OWASP File Upload Cheat Sheet, NIST SSDF (SP 800-218), Privacy by Design.

## 1. Threat Model and Mitigations

| Threat / Attack Vector | OWASP Category | Mitigation Implemented | Verification Status |
|---|---|---|---|
| Unauthorized direct access to another student's file URL (`/files/:id`) | API1:2023 Broken Object Level Authorization (BOLA) | PostgreSQL RLS (`files_select_owner_or_shared`) + `storage.objects` SELECT policy reject queries and signed URL generation for non-owners without active shares. | Verified via automated workflow tests and SQL policy inspection. |
| Admin viewing student file names or downloading student files | API3:2023 Broken Object Property Level Authorization / Privacy | Admin has no `SELECT` policy on `public.files` or `storage.objects`. Admin Dashboard calls `get_admin_dashboard_summary()` returning only `COUNT` and `SUM(size_bytes)`. | Verified by asserting zero filenames in admin payload and SQL RPC definition. |
| Student accessing Admin Dashboard route or RPC | API5:2023 Broken Function Level Authorization | Route guard redirects students; `get_admin_dashboard_summary()` enforces `role = 'admin'` server-side and raises SQLSTATE `42501`. | Verified via service test and SQL policy. |
| Downloading after share revocation | Session / Authorization Desync | Short-lived signed URLs (60s TTL); `file_shares` deletion immediately revokes `files` and `storage.objects` SELECT access for future requests. | Verified via revocation test sequence. |
| Malicious non-PDF upload disguised as `.pdf` | Unrestricted File Upload | Client verifies `.pdf` extension, `application/pdf` MIME, `%PDF-` magic header, and <= 10 MB size; Supabase Storage enforces `allowed_mime_types = ['application/pdf']` and `file_size_limit = 10485760`. | Verified via `validation.test.ts` and `002_rls_and_storage.sql`. |
| Clickjacking, MIME sniffing, XSS | OWASP ASVS V14 | `netlify.toml` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `HSTS`, and strict `Content-Security-Policy`. | Configured in `netlify.toml`. |
| Credential or secret leakage in frontend bundle | OWASP ASVS V2 / V6 | Zero service-role keys in frontend; only public `VITE_SUPABASE_ANON_KEY` and `VITE_SUPABASE_URL` via `.env`. | Verified by repository inspection and `.gitignore`. |

## 2. Privacy Governance
- Data Minimization: Only `email`, `full_name`, `role`, and file metadata (`file_name`, `size_bytes`, `created_at`) are stored.
- Deletion Policy: Deleting a file cascades `file_shares` deletion and removes the storage blob from `vault-files`.
- Logging Hygiene: Client error handling never logs passwords, JWT tokens, or private signed URLs.
