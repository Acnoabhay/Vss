-- VSS OTP login repair: additive, safe to run on an existing installation.
-- Apply after user-management-migration.sql (or any migration that creates vss_id_cards).
-- This migration preserves existing member records and membership numbers.
-- It supersedes OTP-SESSION-PREPARE.sql for OTP deployments.

alter table public.vss_id_cards
  add column if not exists is_blocked boolean not null default false;

create table if not exists public.vss_member_email_otps (
  membership_no text primary key,
  email text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  last_sent_at timestamptz not null default now(),
  verified_at timestamptz,
  session_token_hash text,
  session_expires_at timestamptz
);

alter table public.vss_member_email_otps
  add column if not exists email text,
  add column if not exists otp_hash text,
  add column if not exists expires_at timestamptz,
  add column if not exists attempts integer not null default 0,
  add column if not exists last_sent_at timestamptz not null default now(),
  add column if not exists verified_at timestamptz,
  add column if not exists session_token_hash text,
  add column if not exists session_expires_at timestamptz;

create index if not exists vss_member_email_otps_session_expiry_idx
  on public.vss_member_email_otps (session_expires_at)
  where session_token_hash is not null;

alter table public.vss_member_email_otps enable row level security;
revoke all on public.vss_member_email_otps from public, anon, authenticated;

-- Atomically reserve a new OTP send. Concurrent requests cannot bypass the
-- 60-second cooldown by racing a read followed by an upsert.
create or replace function public.vss_issue_member_otp(
  p_membership_no text,
  p_email text,
  p_otp_hash text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saved text;
begin
  if p_membership_no !~ '^VSS[0-9]{5}$'
     or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or p_otp_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.vss_member_email_otps as current_otp
    (membership_no, email, otp_hash, expires_at, attempts, last_sent_at,
     verified_at, session_token_hash, session_expires_at)
  values
    (upper(p_membership_no), lower(trim(p_email)), p_otp_hash,
     now() + interval '5 minutes', 0, now(), null, null, null)
  on conflict (membership_no) do update
    set email = excluded.email,
        otp_hash = excluded.otp_hash,
        expires_at = excluded.expires_at,
        attempts = 0,
        last_sent_at = now(),
        verified_at = null,
        session_token_hash = null,
        session_expires_at = null
    where current_otp.last_sent_at <= now() - interval '60 seconds'
  returning membership_no into v_saved;

  return v_saved is not null;
end;
$$;

-- Atomically consume an OTP and count failed attempts. The row lock prevents
-- parallel guesses from bypassing the five-attempt limit or reusing a code.
create or replace function public.vss_consume_member_otp(
  p_membership_no text,
  p_email text,
  p_candidate_hash text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_otp public.vss_member_email_otps%rowtype;
begin
  if p_membership_no !~ '^VSS[0-9]{5}$'
     or p_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or p_candidate_hash !~ '^[0-9a-f]{64}$' then
    return 'invalid';
  end if;

  select * into v_otp
  from public.vss_member_email_otps
  where membership_no = upper(p_membership_no)
  for update;

  if not found
     or lower(trim(v_otp.email)) <> lower(trim(p_email))
     or v_otp.otp_hash = 'VERIFIED' then
    return 'invalid';
  end if;

  if v_otp.expires_at <= now() then
    return 'expired';
  end if;

  if v_otp.attempts >= 5 then
    return 'locked';
  end if;

  if v_otp.otp_hash <> p_candidate_hash then
    update public.vss_member_email_otps
    set attempts = least(attempts + 1, 5)
    where membership_no = upper(p_membership_no);
    return 'incorrect';
  end if;

  update public.vss_member_email_otps
  set otp_hash = 'VERIFIED',
      verified_at = now(),
      attempts = 0
  where membership_no = upper(p_membership_no);

  return 'verified';
end;
$$;

revoke all on function public.vss_issue_member_otp(text, text, text)
  from public, anon, authenticated;
revoke all on function public.vss_consume_member_otp(text, text, text)
  from public, anon, authenticated;
grant execute on function public.vss_issue_member_otp(text, text, text)
  to service_role;
grant execute on function public.vss_consume_member_otp(text, text, text)
  to service_role;
