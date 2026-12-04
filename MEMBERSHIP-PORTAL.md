# VSS member portal

The VSS member portal supports new member registration, digital membership cards, QR verification, profile updates, member notices/events and eligible Core Member premium-card requests.

## Existing member sign-in

1. Open [the VSS member portal](https://acnoabhay.github.io/Vss/membership.html).
2. Enter the VSS ID and registered email address.
3. Request the one-time verification code sent to that email.
4. Enter the code to open the portal. The code expires after five minutes; the resulting member session lasts 30 minutes.
5. Update the profile fields available to members. Membership category remains administrator-controlled.

Profile updates and Core Member premium-card actions are sent through the `vss-member-otp` Edge Function and require the active OTP session. The legacy ID-plus-email RPCs are revoked by `supabase/SECURITY-HARDENING-MIGRATION.sql`.

## New member registration

The public registration form creates a VSS ID and digital card, including a QR code. It uses the Supabase public anon/publishable key. Registration remains open; the current registration flow does not independently verify email ownership, so submitted details should not be treated as verified identity until checked by VSS administration.

## Supabase deployment

For new and existing projects, follow [the Supabase setup guide](supabase/SETUP.md) and [migration order](supabase/MIGRATION-ORDER.md). Do not apply the hardening migration until the updated member page and Edge Function are deployed. It removes browser access to the old member lookup/update and premium-card member RPCs.

The member photo bucket is public so digital ID cards can display member photos. Anonymous uploads are restricted to the `members/` path and image MIME declarations; this does not independently verify photo ownership or actual file contents.
