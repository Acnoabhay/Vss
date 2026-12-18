# VSS Admin session security and passkey setup

## What the admin portal enforces

- Supabase Auth sessions are held in page memory only (persistSession: false); the admin portal does not restore a saved login after a reload or a new visit.
- A legacy browser auth-token entry for this Supabase project is cleared when the admin page initializes.
- The portal signs out the local Supabase session on explicit sign-out and makes a best-effort local sign-out request when the page is closed or navigated away from.
- The dashboard locks after 10 minutes without user activity, or when the page has remained in the background for 5 minutes.
- A fresh admin ID/password or registered passkey is required after a new page load.

Browser close events cannot guarantee that a network request reaches Supabase (for example, if the device loses connectivity or the browser process is killed). The local in-memory session is still discarded when the page is destroyed. Supabase access-token JWTs cannot be individually revoked before their expiry; configure a short JWT expiry in the Supabase Auth settings (recommended: 15 minutes) to reduce the remaining exposure window. Keep auto-refresh enabled so an actively used admin page can continue working.

## Enable passkeys in Supabase

Passkey support in Supabase Auth is currently experimental and requires a compatible supabase-js version. The admin portal pins @supabase/supabase-js@2.105.0 and opts into auth.experimental.passkey.

In the Supabase Dashboard for project aukiryqoqpotjuuqwsec:

1. Open **Authentication → Passkeys**.
2. Enable **Passkey authentication**.
3. Set the relying-party display name to **VSS Administration**.
4. Set the relying-party ID to acnoabhay.github.io (hostname only; no scheme or path).
5. Set allowed origin to https://acnoabhay.github.io.
6. Save the settings.

The RP ID must match the site hostname and should remain stable after credentials are enrolled. The site must be served over HTTPS.

## Enrol and use

1. Deploy the admin portal update.
2. Sign in to the VSS Admin Panel using the existing authorised admin ID/email and password.
3. Choose **Register a passkey** in the dashboard and complete the browser/device passkey prompt.
4. On the next visit, choose **Sign in with a passkey**. The authenticator may ask for a biometric, device PIN, or security key.
5. Keep the admin ID/password available as a recovery method.

Passkeys are associated with the Supabase Auth user, not with an Android screen-lock setting. A synced passkey may be available on more than one device if the user's password manager synchronises it.

## Release checks

- Test password login, passkey enrollment, passkey login, invalid passkey, logout, page reload, tab close/reopen, and the 5-minute background / 10-minute inactivity lock.
- Confirm the login screen appears after every fresh page load.
- Test the admin and departmental roles separately.
- Do not claim the feature is live until the PR is merged, Pages is redeployed, and the Supabase Passkeys setting above is enabled.
