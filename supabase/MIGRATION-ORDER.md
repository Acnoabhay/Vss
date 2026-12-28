# Supabase migration order

This guide separates a fresh installation from an existing project. Back up the project before applying SQL changes and run each file in the Supabase SQL Editor in the order shown.

## Fresh installation

1. `schema.sql` — member table, sequence, registration RPC, photo bucket, base member portal and notices/events foundation.
2. `REGISTRATION-CATEGORY-HARDENING.sql` — restrict public registration to Student Member, Alumni Member, Faculty Member or Volunteer; privileged committee categories remain administrator-assigned.
3. `dashboard-admin-migration.sql` — admin dashboard tables and policies (if not already included in the current base schema).
4. `user-management-migration.sql` — blocked-member flag, member limit and admin member operations.
5. `departmental-admin-migration.sql` — departmental admin roles and RPCs.
6. `departmental-admin-profiles-migration.sql` and `departmental-admin-designation-migration.sql` — departmental profile/designation additions.
7. `departmental-admin-rpc-permissions.sql` — departmental RPC permission enforcement.
8. `admin-permission-management-migration.sql` — granular permission catalogue and grants.
9. `event-gallery-migration.sql` and `homepage-gallery-migration.sql` — gallery/event additions.
10. `public-bulletin-access-migration.sql` — public bulletin read access.
11. `core-member-premium-cards.sql` — premium card request and admin review workflow.
12. `OTP-LOGIN-REPAIR.sql` — ensure the member block/session columns exist and install atomic OTP issue/consume RPCs. This is additive and preserves existing member rows.
13. Deploy the updated `vss-member-otp` Edge Function, configure its secrets, and deploy the updated member page.
14. After the new member page is live and smoke-tested, run `SECURITY-HARDENING-MIGRATION.sql` to revoke legacy ID-plus-email RPC access.

Some SQL files were authored at different points in the project and may repeat definitions already present in `schema.sql`. Review the file against the target database before running it; do not blindly rerun destructive or non-idempotent statements. The order above is a dependency guide, not a claim that every file is required for every project.

## Existing installation

- Identify which migrations have already been applied; do not rerun the full sequence.
- Apply `REGISTRATION-CATEGORY-HARDENING.sql` once to replace the public registration RPC; it is additive and does not modify existing member rows.
- Take a database backup/export.
- Apply only missing migrations, respecting dependencies such as `is_blocked` being added before premium-card logic.
- Apply OTP-LOGIN-REPAIR.sql before deploying the updated Edge Function. It includes the session columns from OTP-SESSION-PREPARE.sql and adds atomic OTP throttling/consumption.
- Deploy the Edge Function, then the updated member page, and only then apply SECURITY-HARDENING-MIGRATION.sql.
- Run the release checklist and verify registration, member OTP, profile updates, admin login, permissions, notices, events and premium card approval.

## Files

- `schema.sql`
- `REGISTRATION-CATEGORY-HARDENING.sql`
- `dashboard-admin-migration.sql`
- `user-management-migration.sql`
- `departmental-admin-migration.sql`
- `departmental-admin-profiles-migration.sql`
- `departmental-admin-designation-migration.sql`
- `departmental-admin-rpc-permissions.sql`
- `admin-permission-management-migration.sql`
- `event-gallery-migration.sql`
- `homepage-gallery-migration.sql`
- `public-bulletin-access-migration.sql`
- `core-member-premium-cards.sql`
- `OTP-SESSION-PREPARE.sql` (legacy preparation step; superseded by OTP-LOGIN-REPAIR.sql)
- `OTP-LOGIN-REPAIR.sql`
- `SECURITY-HARDENING-MIGRATION.sql`


## Creator Corner (new)

After `admin-permission-management-migration.sql`, run `creator-corner-migration.sql` in Supabase Dashboard → SQL Editor. This creates the persistent creator-profile table, public portrait bucket, row-level security policies and Creator Corner permission keys. Deploy the updated `admin.html` and `creator-corner.html` website files. Assign `creator.view`, `creator.manage`, `creator.publish` and `creator.delete` to the intended admin account from Main Admin → Manage admins → permissions.
