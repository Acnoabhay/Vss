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

## Unified experience and identity design

The 2026 experience refresh introduces one shared design system across the public homepage, login chooser, member portal and admin workspace. It includes responsive layouts, restrained light/dark palettes, accessible motion and reduced-motion support, improved form and navigation states, an updated landscape member ID card, a matching A4 landscape membership PDF, high-resolution image exports and refreshed departmental administrator ID/PDF styling. The new layers are `assets/vss-experience-refresh.css` and `assets/vss-experience.js`. Existing membership IDs, database records, QR verification payloads, authentication and role permissions are retained. The design refresh is a frontend change; it does not reissue IDs or alter membership records.

## Admin session security and passkeys

The admin portal uses page-memory-only sessions and requires fresh authentication after reload or a new visit. It locks after 10 minutes of inactivity or 5 minutes in the background, and includes optional Supabase WebAuthn passkeys. Before passkeys can be used, enable them in Supabase Authentication → Passkeys and configure the VSS relying-party hostname and HTTPS origin. Follow [the admin session and passkey setup guide](supabase/ADMIN-SESSION-AND-PASSKEYS.md) before release. Browser close events cannot guarantee a server request reaches Supabase, so a short JWT expiry is also recommended.

## Registration categories and public status

Public registration is limited by the `REGISTRATION-CATEGORY-HARDENING.sql` migration to Student Member, Alumni Member, Faculty Member or Volunteer. Core and committee designations must be assigned by an authorised VSS administrator; a visitor cannot grant themselves a privileged category through the public registration RPC. Apply this migration once to an existing database after taking a backup. It does not change existing member rows.

VSS is an independent, student-led community initiative. The website must not imply official college recognition, affiliation or verification unless that status is formally confirmed and documented.

## Member portal verification

Existing members now verify access with a one-time code sent to the email address registered to their VSS ID. The code expires after five minutes; a successful verification creates a short-lived member session for profile updates and Core Member card actions. Membership category is controlled by VSS administration and cannot be self-upgraded through the member profile form.

The OTP Edge Function requires the secrets documented in [supabase/SETUP.md](supabase/SETUP.md). The hardening migration revokes the older ID-plus-email member RPCs after the updated portal is deployed.

## Security and release checks

- Apply [the additive OTP session preparation](supabase/OTP-SESSION-PREPARE.sql), deploy the updated Edge Function and website, then apply [the final member portal hardening migration](supabase/SECURITY-HARDENING-MIGRATION.sql).
- Deploy the updated `vss-member-otp` Edge Function.
- GitHub Actions runs a local-reference and secret-leak check before Pages deployment.
- Review [the release checklist](supabase/RELEASE-CHECKLIST.md) after any Supabase or admin permission change.
