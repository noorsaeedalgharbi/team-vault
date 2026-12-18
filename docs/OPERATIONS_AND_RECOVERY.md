# Operations, Backup, and Disaster Recovery Plan — Team Vault

Standards Reference: ISO/IEC 25010:2023 (Reliability), Master Execution Directive Sections 17.A, 17.B, 18.1, 18.6.

## 1. Recovery Objectives
- Recovery Point Objective (RPO): 24 hours (daily automated PostgreSQL snapshots via Supabase managed backups; Point-in-Time Recovery optional on Pro tier).
- Recovery Time Objective (RTO): 2 hours for full stack restoration (re-applying versioned SQL migrations + redeploying Netlify production build from Git).

## 2. Database Backup and Migration Strategy
- All schema changes are strictly versioned in `supabase/migrations/001_initial_schema.sql` and `002_rls_and_storage.sql`.
- Destructive schema edits require a pre-migration database export via `pg_dump` or Supabase Dashboard Backups.
- Orphan Prevention: Upload logic performs compensating storage object removal if metadata insertion fails.

## 3. Monitoring and Incident Response
1. Frontend Build and Runtime Health:
   - Monitor Netlify deploy logs and HTTP status codes.
   - Structured UI error states guide users to retry failed uploads without losing session context.
2. Backend and Storage Health:
   - Monitor Supabase Auth logs, Database query errors, and Storage bandwidth/quota usage via Supabase Dashboard.
3. Incident Response Steps:
   - Suspected Unauthorized Access: Rotate `anon` key if compromised, inspect `file_shares` and RLS status (`SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public'`), and revoke active sessions.
   - Broken Deployment: Use Netlify "Publish deploy" rollback to instantly revert to the previous immutable production build.
