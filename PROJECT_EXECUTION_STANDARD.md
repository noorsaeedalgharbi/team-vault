# PROJECT EXECUTION STANDARD AND MASTER ENGINEERING CONTRACT
## Team Vault (Khaznat Al-Fareeq) — Cloud Storage Web Application

Document Type: Binding Engineering Specification and Quality Gate Checklist
Language Policy: Arabic (Default RTL) and English (LTR)
Governing Directive: Universal AI App Builder — Master Execution Directive (Sections 1 to 18)

---

## 1. PROJECT UNDERSTANDING AND DOMAIN BOUNDARIES

### 1.1 Purpose
Team Vault is a cloud-based file storage and selective sharing web application designed for student teams. Each student authenticates into a private workspace, uploads PDF project files from mobile or desktop, downloads them from any device, shares specific files with selected teammates, revokes access when collaboration ends, and allows a company administrator to monitor account storage usage without accessing file names or file contents.

### 1.2 Users and Roles
1. Student (Owner / Recipient):
   - Pre-provisioned trial accounts: Shahad, Nour, Ghadeer.
   - Capabilities: Sign in, view owned files ("My Files"), upload PDF files, download owned files, share owned files by teammate email, revoke active shares, view incoming shared files ("Shared with Me"), download authorized shared files, and receive access denial when opening unauthorized file links.
2. Administrator (Company Manager):
   - Pre-provisioned independent trial account: Admin.
   - Capabilities: Sign in, view Company Dashboard ("Admin Dashboard"), view total student account count, total cloud storage consumed, and per-account aggregated file count and storage size.
   - Strict Privacy Constraint: Cannot view file names, file paths, file contents, or download student files.

### 1.3 Core Business Workflows
1. Authentication and Role Routing:
   - Student redirects to "My Files".
   - Administrator redirects to "Company Dashboard".
2. Private Upload and Storage Persistence:
   - Validate PDF format (extension, MIME type, PDF magic bytes, max size).
   - Upload to private cloud object storage with progress indicator.
   - Persist metadata (`file_id`, `file_name`, `size_bytes`, `uploaded_at`, `storage_path`, `owner_id`).
   - Update user storage meter immediately.
3. Selective Sharing and Cross-Device Access:
   - Owner shares file with a valid registered student email.
   - Recipient sees file under "Shared with Me" with owner name and size, and can download via short-lived signed URL.
4. Access Control Enforcement (Unauthorized Access):
   - Non-authorized user (e.g., Ghadeer) opening the direct file route receives the access-denied state ("ما عندك صلاحية" / "You do not have permission") and server-side rejection on storage download.
5. Share Revocation:
   - Owner removes share record; subsequent download attempts by the former recipient are rejected by server-side authorization. Previously downloaded local copies remain on the recipient's device, while owner access remains intact.
6. Privacy-Preserving Usage Metering:
   - Administrator views aggregated counts and byte totals per account only.

---

## 2. APPLICABLE INTERNATIONAL STANDARDS

Every phase must verify compliance against the following standards (without claiming formal third-party certification):

1. ISO/IEC 25010:2023 — Systems and Software Quality Requirements and Evaluation (SQuaRE): Functional suitability, performance efficiency, compatibility, interaction capability, reliability, security, maintainability, flexibility.
2. ISO/IEC 25012 — Data Quality Model: Accuracy, completeness, consistency, and confidentiality of file metadata and usage metrics.
3. ISO 9241-210 and ISO 9241-11 — Human-Centred Design and Usability: Clear visual hierarchy, actionable feedback, error recovery, and task efficiency.
4. W3C WCAG 2.2 Level AA — Web Content Accessibility Guidelines: Minimum 4.5:1 text contrast, full keyboard navigation, visible focus indicators, semantic landmarks, screen-reader labels, and `prefers-reduced-motion` support.
5. W3C Internationalization (i18n) and Unicode Bidirectional Algorithm (UAX #9): Full Arabic (RTL) and English (LTR) support, mirrored layouts, directional icons, localized numbers, dates, and file sizes.
6. OWASP ASVS v4.0.3 (Levels 1 and 2) — Application Security Verification Standard: Session integrity, server-side access control, secure headers, input validation.
7. OWASP API Security Top 10 (2023):
   - API1 (BOLA): Enforce object ownership and share checks on every file/download/share operation.
   - API3 (BOPLA): Restrict Admin endpoints/RPCs to aggregated counts and byte sums only.
   - API5 (BFLA): Enforce role guards on Admin endpoints and routes.
8. OWASP File Upload Security Guidelines: Server and client validation of MIME type (`application/pdf`), extension (`.pdf`), magic header (`%PDF-`), size bounds, safe storage keys, and non-public bucket with short-lived signed URLs.
9. NIST SSDF (SP 800-218) — Secure Software Development Framework: Dependency vulnerability auditing, secret exclusion, reproducible builds, and automated verification.
10. Privacy by Design (GDPR Article 25 Principles): Data minimization and strict separation between billing/usage metrics and user file contents.
11. RFC 9110 (HTTP Semantics) and OpenAPI 3.1: Clean API/RPC contracts and consistent error modeling.
12. SemVer 2.0.0 and Software Supply Chain Hygiene: Locked dependency versions, license review, and SBOM generation capability.

---

## 3. ARCHITECTURE AND TECHNOLOGY STACK

- Frontend Web Application: React + TypeScript + Vite + Tailwind CSS.
- State and Data Layer: Structured client service layer + strict TypeScript domain types.
- Internationalization: Dedicated structured i18n dictionary module (`ar` and `en`) with persistent locale preference, dynamic `dir="rtl"` / `dir="ltr"`, and zero hardcoded UI strings.
- Backend, Auth, Database, and Storage: Supabase (PostgreSQL with Row Level Security, Supabase Auth, Private Storage Bucket, and `SECURITY DEFINER` RPC for Admin aggregation).
- Hosting and Deployment: Netlify with HTTPS, SPA routing fallback, security HTTP headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), and environment variable isolation.
- Testing Stack: Vitest + React Testing Library + axe-core/accessibility checks + TypeScript strict compiler (`tsc --noEmit`) + ESLint + production build verification (`npm run build`).

---

## 4. UI/UX DESIGN SYSTEM AND RESPONSIVENESS RULES

- Visual Identity: Clean airy cloud-white surfaces (`#F4F8FD` / `#FFFFFF`), high-contrast deep navy text (`#0B2545`), cobalt blue primary actions (`#0369A1` / `#075985` meeting WCAG AA contrast >= 4.5:1 with white text), and indigo-violet secondary folder accents (`#6D5DF6` / `#5B21B6`).
- Typography: Self-hosted variable bilingual fonts (`Alexandria` for display/headings and `Readex Pro` for body/tables/forms, loaded locally via `@font-face` from `public/fonts/`).
- Tokenized Design System: Centralized CSS variables and Tailwind theme tokens for colors, spacing, radii, shadows, typography scale, and interaction states (default, hover, active, focus-visible, disabled, loading, error).
- Required Screens and States (All Completed Equally):
  1. Sign-In Screen (branding, email, password, language switcher, validation, loading, auth error).
  2. My Files Screen (navigation bar, storage usage meter, PDF upload dropzone/button with progress bar, success/retry states, file list/table, download, share modal, revoke share).
  3. Shared with Me Screen (incoming file list with owner name and size, download, empty state "ما في ملفات مشتركة" / "No shared files").
  4. Protected File Access Screen (`/files/:id` for link verification, download, and access-denied state "ما عندك صلاحية" / "You do not have permission").
  5. Company Admin Dashboard (KPI cards for student account count and total storage, per-account summary table with no filenames or content).
- Responsive Matrix: Tested across small mobile (320px-360px), standard mobile (375px-414px), large mobile (428px), tablet (768px-1024px), and desktop (1280px-1920px) in portrait and landscape orientations with zero horizontal overflow, zero text clipping, and minimum 44x44px touch targets.

---

## 5. CONDITIONAL REQUIREMENT RULE (NON-APPLICABLE ITEMS)

Per Section 17.L of the Master Execution Directive, items outside the project's scope are documented explicitly rather than ignored:

- Native Android APK/AAB and Native iOS IPA/App Store Release Readiness (Sections 12, 17.I): Not Applicable. Reason: This project is explicitly specified as a cross-device responsive web application accessed via mobile and laptop browsers and hosted on Netlify. Mobile support is delivered and tested via responsive web design and touch-friendly UI.
- Payment / Financial / Healthcare Compliance (Section 18.5): Not Applicable. Reason: This is an educational cloud storage SaaS project with pre-provisioned trial accounts and no monetary transactions or medical data.
- Live Cloud Deployment Verification: Marked BLOCKED until external Supabase project credentials and Netlify deployment authorization are supplied by the user. All SQL schemas, RLS policies, storage policies, and frontend builds are delivered ready for immediate deployment.

---

## 6. PHASED EXECUTION GATES AND MANDATORY CHECKLIST

Every phase must be completed in order. No phase may be marked complete without inspected files and executed verification checks.

### Phase 1: Requirements and Architecture Definition
- [ ] Document functional requirements, user roles, workflows, and data model.
- [ ] Define API/RPC contracts and security boundaries.
- [ ] Record non-applicable directive items with justification.

### Phase 2: Design System and Bilingual Localization Architecture
- [ ] Establish centralized design tokens (light surfaces, purple primary palette, WCAG AA contrast).
- [ ] Implement full Arabic (RTL) and English (LTR) localization dictionaries with zero hardcoded UI strings.
- [ ] Implement runtime language switcher preserving route, form state, and session preference.

### Phase 3: Project Foundation and Core UI Implementation
- [ ] Initialize TypeScript + Vite + React + Tailwind project with strict compiler settings.
- [ ] Build accessible layout shell, responsive navigation, and all 5 screens plus all empty, loading, progress, success, error, and access-denied states.

### Phase 4: Backend, Database Migrations, and Security Controls
- [ ] Write PostgreSQL schema migrations (`profiles`, `files`, `file_shares`, indexes, constraints).
- [ ] Write strict Row Level Security (RLS) policies for student ownership, active share access, and revocation.
- [ ] Write Private Storage Bucket policies and PDF validation rules.
- [ ] Write `SECURITY DEFINER` Admin summary RPC exposing only counts and byte totals (zero file names or paths).
- [ ] Write seed script / provisioning guide for the 4 required accounts (Shahad, Nour, Ghadeer, Admin).
- [ ] Connect frontend service layer cleanly to Supabase client with typed error handling and environment validation.

### Phase 5: Security Hardening and Error Management
- [ ] Enforce client + server PDF validation (extension, MIME, `%PDF-` signature, size limit).
- [ ] Configure short-lived signed URLs for file downloads.
- [ ] Configure HTTP security headers in `netlify.toml` (CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy).
- [ ] Ensure zero secrets in repository and zero sensitive data in structured logs.

### Phase 6: Automated Testing and Verification
- [ ] Unit tests: validation, formatting (localized bytes/dates), authorization rules, i18n parity (every AR key exists in EN and vice versa).
- [ ] Integration / Journey tests covering all acceptance scenarios:
  - Shahad upload on mobile viewport and download on desktop viewport.
  - Nour empty state before share, appearance and download after share.
  - Ghadeer access denied ("ما عندك صلاحية") on file route.
  - Share revocation for Nour rejecting subsequent download while keeping Shahad's file intact.
  - Admin dashboard showing accurate meter totals with zero filenames and blocking student access.
- [ ] Responsive layout and RTL/LTR direction tests.
- [ ] Accessibility audit checks (labels, keyboard focus, contrast).
- [ ] Static analysis (`tsc --noEmit`, `eslint`), dependency audit (`npm audit`), and production build (`npm run build`).

### Phase 7: Final Delivery Package and Reporting
- [ ] Organize deliverables cleanly: source code, `supabase/` SQL migrations & seed, `docs/` (architecture, API contracts, security assessment, backup/RTO/RPO & operations, deployment guide, presentation guide), `.env.example`, and `QA_REPORT.md`.
- [ ] Report real execution status of every item using strictly: `PASS`, `FAIL`, `BLOCKED`, or `NOT TESTED`.
