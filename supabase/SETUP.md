# VSS ID Portal setup

## New Supabase project

1. Open your Supabase project dashboard.
2. Run `supabase/schema.sql` in SQL Editor.
3. Run the migrations in the order listed in [MIGRATION-ORDER.md](MIGRATION-ORDER.md).
4. In Authentication → Users, create and confirm the main administrator account `info.vsscommunity@gmail.com` with a strong private password.
5. Public member registration: https://acnoabhay.github.io/Vss/membership.html
6. Admin portal: https://acnoabhay.github.io/Vss/admin.html
7. Main Admin login ID: `Acnoabhay17` (the password belongs to the Supabase Auth user above).

## Existing Supabase project

Do not rerun `schema.sql` as a routine update. Back up the database, compare the current schema, then apply the ordered migrations in [MIGRATION-ORDER.md](MIGRATION-ORDER.md). Apply OTP-SESSION-PREPARE.sql first so the Edge Function's session columns exist. Then configure secrets and deploy vss-member-otp. Deploy the updated website next. Only after the updated page is live should you apply SECURITY-HARDENING-MIGRATION.sql; that final step revokes the old member RPCs.

## Member email OTP configuration

The member portal uses the `vss-member-otp` Supabase Edge Function for existing-member verification, profile updates and Core Member card requests. Configure these Edge Function secrets in the Supabase project:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` — secret; never expose in browser code
- `RESEND_API_KEY` — secret
- `OTP_FROM_EMAIL` — a sender/domain verified with Resend
- `OTP_PEPPER` — a long, randomly generated secret, different from every other key

Deploy the function from the repository root:

```sh
supabase functions deploy vss-member-otp
supabase secrets set RESEND_API_KEY=... OTP_FROM_EMAIL=... OTP_PEPPER=...
```

Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions in the normal project environment. Confirm that all required secrets are present before enabling the updated member portal.

## Important security notes

- The public pages use only the Supabase anon/publishable key.
- Do not expose the service-role key, Resend API key, OTP pepper or JWT signing secret in frontend files.
- Member verification codes expire after five minutes and are limited to five attempts. A successful code issues a 30-minute session.
- A VSS ID and email address alone are not accepted as member authentication after the hardening migration.
- Membership category changes are reserved for VSS administrators.
- Public registration is still open and does not currently verify email ownership. Review new registrations before treating the submitted identity details as independently verified.
- The public member-photo bucket supports registration uploads. The upload policy confines uploads to the `members/` folder and declared image MIME types; it does not independently prove who owns the uploaded photo.
