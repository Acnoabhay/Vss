-- LEGACY VSS OTP session schema preparation
-- New deployments should run OTP-LOGIN-REPAIR.sql instead; it includes these
-- session columns and adds the atomic OTP issue/consume RPCs used by the current Edge Function.
-- Apply after schema.sql and user-management-migration.sql, and after the
-- core-member-premium-cards.sql migration if premium-card features are enabled.
-- This additive step is safe to run before deploying the updated Edge Function.
-- It does NOT revoke legacy RPC grants; the current live page keeps working
-- until the updated member page is deployed and SECURITY-HARDENING-MIGRATION.sql
-- is applied as the final cut-over step.

alter table public.vss_member_email_otps
  add column if not exists verified_at timestamptz,
  add column if not exists session_token_hash text,
  add column if not exists session_expires_at timestamptz;

create index if not exists vss_member_email_otps_session_expiry_idx
  on public.vss_member_email_otps (session_expires_at)
  where session_token_hash is not null;

alter table public.vss_member_email_otps enable row level security;
revoke all on public.vss_member_email_otps from public, anon, authenticated;
