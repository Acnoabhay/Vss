-- VSS member portal security hardening
-- Apply AFTER schema.sql, user-management-migration.sql and core-member-premium-cards.sql.
-- Apply supabase/OTP-LOGIN-REPAIR.sql before deploying the updated vss-member-otp
-- Edge Function and membership.html. That migration installs the atomic OTP RPCs.
-- This migration preserves public registration and the member portal, but changes
-- existing-member access and edits to require a short-lived email OTP session.

alter table public.vss_member_email_otps
  add column if not exists verified_at timestamptz,
  add column if not exists session_token_hash text,
  add column if not exists session_expires_at timestamptz;

create index if not exists vss_member_email_otps_session_expiry_idx
  on public.vss_member_email_otps (session_expires_at)
  where session_token_hash is not null;

-- Member-facing RPCs previously treated possession of an ID + email address as
-- identity proof. The updated portal uses the vss-member-otp Edge Function instead.
revoke all on function public.vss_check_member_access(text,text) from public, anon, authenticated;
revoke all on function public.vss_get_my_member_card(text) from public, anon, authenticated;
revoke all on function public.vss_get_member_card_by_number(text,text) from public, anon, authenticated;
revoke all on function public.vss_update_member_card(text,text,text,text,text,text,text,text) from public, anon, authenticated;
revoke all on function public.vss_core_card_request(text,text,text) from public, anon, authenticated;
revoke all on function public.vss_core_card_status(text,text) from public, anon, authenticated;
revoke all on function public.vss_core_card_get(text,text) from public, anon, authenticated;

-- Keep the anonymous registration photo upload compatible, while confining
-- uploads to the intended folder and declared image formats.
drop policy if exists "VSS members can upload ID photos" on storage.objects;
create policy "VSS members can upload ID photos"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'vss-member-photos'
  and name like 'members/%'
  and lower(coalesce(metadata->>'mimetype','')) in ('image/jpeg','image/png','image/webp')
);

-- OTP/session records are private. Only the Edge Function's service role accesses them.
alter table public.vss_member_email_otps enable row level security;
revoke all on public.vss_member_email_otps from public, anon, authenticated;
