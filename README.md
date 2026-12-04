# VSS — Vidyarthi Seva Sangathan

Independent student-led VSS community website and member platform.

## Website and deployment

The public website is deployed to GitHub Pages from `main` using GitHub Actions. The Pages artifact contains only the public HTML pages and `assets/`; Supabase SQL, Edge Function source and internal setup documentation are not published as website files.

- Public website: [VSS Community](https://acnoabhay.github.io/Vss/)
- Member portal: [membership.html](https://acnoabhay.github.io/Vss/membership.html)
- Admin portal: [admin.html](https://acnoabhay.github.io/Vss/admin.html)

The existing visual system, VSS identity, content, member registration, digital ID cards, QR verification, notices, events, gallery and admin workflows remain part of the site.

## Supabase setup

For a new Supabase project, run `supabase/schema.sql` first. For an existing installation, do not rerun the base schema blindly: follow the migration order in [supabase/MIGRATION-ORDER.md](supabase/MIGRATION-ORDER.md).

The browser uses only the Supabase publishable/anon key. Never put a service-role/secret key, JWT signing secret, Resend key or OTP pepper in HTML, JavaScript served to visitors, GitHub Pages artifacts or public commits.

## Member portal verification

Existing members now verify access with a one-time code sent to the email address registered to their VSS ID. The code expires after five minutes; a successful verification creates a short-lived member session for profile updates and Core Member card actions. Membership category is controlled by VSS administration and cannot be self-upgraded through the member profile form.

The OTP Edge Function requires the secrets documented in [supabase/SETUP.md](supabase/SETUP.md). The hardening migration revokes the older ID-plus-email member RPCs after the updated portal is deployed.

## Security and release checks

- Apply [the additive OTP session preparation](supabase/OTP-SESSION-PREPARE.sql), deploy the updated Edge Function and website, then apply [the final member portal hardening migration](supabase/SECURITY-HARDENING-MIGRATION.sql).
- Deploy the updated `vss-member-otp` Edge Function.
- GitHub Actions runs a local-reference and secret-leak check before Pages deployment.
- Review [the release checklist](supabase/RELEASE-CHECKLIST.md) after any Supabase or admin permission change.
