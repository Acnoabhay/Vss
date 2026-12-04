# VSS release checklist

## Before deployment

- [ ] Confirm the target branch and review the exact diff.
- [ ] Confirm the Supabase project URL and browser key point to the intended project.
- [ ] Confirm no service-role key, Resend key, OTP pepper or JWT signing secret is present in frontend files or the Pages artifact.
- [ ] Back up Supabase before applying SQL.
- [ ] Confirm the database has the prerequisite member, admin, permission, gallery and premium-card migrations.
- [ ] Configure Edge Function secrets and deploy `vss-member-otp`.
- [ ] Apply `OTP-SESSION-PREPARE.sql` before deploying the new Edge Function.
- [ ] Deploy the updated member portal before revoking legacy member RPC access.
- [ ] Apply `SECURITY-HARDENING-MIGRATION.sql` only after the new portal and Edge Function are live.

## Smoke tests

- [ ] Open the public home page on desktop and mobile.
- [ ] Register a test member and confirm a unique VSS ID and QR code are generated.
- [ ] Verify the registration photo appears on the card.
- [ ] Request an OTP for an existing member; confirm the code arrives at the registered email.
- [ ] Confirm an incorrect code is rejected and the fifth incorrect attempt is rate-limited.
- [ ] Confirm a correct code opens the member portal.
- [ ] Update the member name, branch, semester, phone and photo; confirm the change persists.
- [ ] Confirm the member cannot change their membership category through the portal.
- [ ] Confirm a blocked member cannot open the portal.
- [ ] Confirm a non-core category cannot request a premium card.
- [ ] Confirm eligible Core Member/Core Team/Organizing Committee requests remain pending until admin approval.
- [ ] Sign in to the main admin account and test member management, permissions, notices, events and gallery.
- [ ] Confirm published public content remains visible while drafts remain private.
- [ ] Confirm GitHub Pages deployment completes and all four pages and local assets load.

## Operational follow-up

- [ ] Review Supabase Edge Function logs for failed OTP sends and unexpected errors.
- [ ] Review registration records for abuse; public registration does not prove email ownership.
- [ ] Rotate any secret that has ever been committed or exposed.
- [ ] Keep a record of applied migration filenames and dates.
