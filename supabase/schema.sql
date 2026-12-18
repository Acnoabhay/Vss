-- VSS public instant ID registration + private admin portal
-- Run this complete script in Supabase SQL Editor.
create extension if not exists pgcrypto;
drop trigger if exists vss_auth_user_created on auth.users;

create table if not exists public.vss_id_cards (
  id uuid primary key default gen_random_uuid(),
  membership_no text not null unique,
  full_name text not null,
  photo_url text not null default '',
  branch text not null,
  semester text not null,
  phone text not null,
  email text not null,
  membership_category text not null,
  created_at timestamptz not null default now()
);
alter table public.vss_id_cards add column if not exists photo_url text not null default '';

drop index if exists public.vss_id_cards_name_unique;
create unique index if not exists vss_id_cards_email_unique on public.vss_id_cards (lower(trim(email)));
create unique index if not exists vss_id_cards_phone_unique on public.vss_id_cards (regexp_replace(phone, '\D', '', 'g'));

create sequence if not exists public.vss_id_number_seq as integer minvalue 0 maxvalue 99999 start 0 increment 1 no cycle;

drop function if exists public.vss_register_member(text,text,text,text,text,text,text);
create or replace function public.vss_register_member(
 p_full_name text,p_branch text,p_semester text,p_phone text,p_email text,p_category text,p_photo_url text
)
returns table(membership_no text,full_name text,branch text,semester text,membership_category text,photo_url text)
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
 v_no text;
 v_phone text;
 v_email text;
 v_category text;
 v_name text;
 v_branch text;
 v_semester text;
 v_photo text;
begin
 v_name:=trim(coalesce(p_full_name,''));
 v_branch:=trim(coalesce(p_branch,''));
 v_semester:=trim(coalesce(p_semester,''));
 v_phone:=regexp_replace(coalesce(p_phone,''),'\D','','g');
 v_email:=lower(trim(coalesce(p_email,'')));
 v_photo:=trim(coalesce(p_photo_url,''));
 v_category:=case lower(trim(coalesce(p_category,'')))
   when 'student member' then 'Student Member'
   when 'alumni member' then 'Alumni Member'
   when 'faculty member' then 'Faculty Member'
   when 'volunteer' then 'Volunteer'
   else null
 end;

 if length(v_name)<2 or length(v_name)>100
 or length(v_branch)<2 or length(v_branch)>100
 or length(v_semester)=0 or length(v_semester)>40
 or length(v_phone)<10 or length(v_phone)>15
 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 or v_category is null
 or length(v_photo)=0 or length(v_photo)>2048 then
  raise exception 'Please provide valid registration details and select an available membership category.';
 end if;

 if exists(
   select 1 from public.vss_id_cards m
   where lower(trim(m.email))=v_email
      or regexp_replace(m.phone,'\D','','g')=v_phone
 ) then
  raise exception 'This mobile number or email address is already registered.';
 end if;

 v_no:='VSS'||lpad(nextval('public.vss_id_number_seq')::text,5,'0');
 return query
 insert into public.vss_id_cards as m
  (membership_no,full_name,branch,semester,phone,email,membership_category,photo_url)
 values
  (v_no,v_name,v_branch,v_semester,trim(coalesce(p_phone,'')),v_email,v_category,v_photo)
 returning m.membership_no,m.full_name,m.branch,m.semester,m.membership_category,m.photo_url;
exception when unique_violation then
 raise exception 'This mobile number or email address is already registered. Please check your details.';
end;
$$;

revoke all on function public.vss_register_member(text,text,text,text,text,text,text) from public;
grant execute on function public.vss_register_member(text,text,text,text,text,text,text) to anon,authenticated;

-- Public photo bucket: anonymous members may upload images; public read enables ID cards to display them.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('vss-member-photos','vss-member-photos',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "VSS members can upload ID photos" on storage.objects;
create policy "VSS members can upload ID photos" on storage.objects
for insert to anon,authenticated with check (bucket_id='vss-member-photos');
grant insert on storage.objects to anon,authenticated;

alter table public.vss_id_cards enable row level security;
drop policy if exists "VSS admin can read members" on public.vss_id_cards;
drop policy if exists "VSS admin can delete members" on public.vss_id_cards;
create policy "VSS admin can read members" on public.vss_id_cards for select to authenticated
 using(lower(coalesce(auth.jwt()->>'email',''))='info.vsscommunity@gmail.com');
create policy "VSS admin can delete members" on public.vss_id_cards for delete to authenticated
 using(lower(coalesce(auth.jwt()->>'email',''))='info.vsscommunity@gmail.com');
revoke all on public.vss_id_cards from anon;
grant select,delete on public.vss_id_cards to authenticated;
-- Create the admin Auth user separately; the email allowlist above is enforced by RLS.


-- Secure self-service retrieval for existing members.
-- Step 1 only confirms that the supplied membership ID and registered email match.
-- It does not return member data or expose the stored email address.
create or replace function public.vss_check_member_access(p_membership_no text,p_email text)
returns boolean
language sql
security definer
set search_path=public
as $$
 select exists(
  select 1 from public.vss_id_cards m
  where upper(m.membership_no)=upper(trim(coalesce(p_membership_no,'')))
    and lower(trim(m.email))=lower(trim(coalesce(p_email,'')))
 );
$$;
revoke all on function public.vss_check_member_access(text,text) from public;
grant execute on function public.vss_check_member_access(text,text) to anon,authenticated;

-- Step 2 returns the card only after Supabase email OTP authentication,
-- and only when the authenticated email matches the member record.
create or replace function public.vss_get_my_member_card(p_membership_no text)
returns table(membership_no text,full_name text,branch text,semester text,membership_category text,photo_url text)
language sql
stable
security definer
set search_path=public
as $$
 select m.membership_no,m.full_name,m.branch,m.semester,m.membership_category,m.photo_url
 from public.vss_id_cards m
 where upper(m.membership_no)=upper(trim(coalesce(p_membership_no,'')))
   and lower(trim(m.email))=lower(coalesce(auth.jwt()->>'email',''))
   and auth.uid() is not null;
$$;
revoke all on function public.vss_get_my_member_card(text) from public;
grant execute on function public.vss_get_my_member_card(text) to authenticated;


-- Remove the earlier ID-only public lookup so email OTP is mandatory.
drop function if exists public.vss_get_member_card_by_number(text);


-- Public self-service member card retrieval using the membership number
-- and the email address registered to that same record. No OTP is used.
create or replace function public.vss_get_member_card_by_number(p_membership_no text,p_email text)
returns table(membership_no text,full_name text,branch text,semester text,membership_category text,photo_url text)
language sql
stable
security definer
set search_path=public
as $$
 select m.membership_no,m.full_name,m.branch,m.semester,m.membership_category,m.photo_url
 from public.vss_id_cards m
 where upper(m.membership_no)=upper(trim(coalesce(p_membership_no,'')))
   and lower(trim(m.email))=lower(trim(coalesce(p_email,'')))
 limit 1;
$$;
revoke all on function public.vss_get_member_card_by_number(text,text) from public;
grant execute on function public.vss_get_member_card_by_number(text,text) to anon,authenticated;

-- Private short-lived OTP store used by the vss-member-otp Edge Function.
create table if not exists public.vss_member_email_otps (
 membership_no text primary key,
 email text not null,
 otp_hash text not null,
 expires_at timestamptz not null,
 attempts integer not null default 0,
 last_sent_at timestamptz not null default now()
);
alter table public.vss_member_email_otps enable row level security;
revoke all on public.vss_member_email_otps from public,anon,authenticated;


-- Member portal update support (also provided as supabase/member-portal-update.sql).
-- VSS member portal: allow members to update their own digital ID.
-- Run this file once in Supabase Dashboard -> SQL Editor.
-- Access uses the existing VSS ID + registered email match; no OTP is used.

drop function if exists public.vss_get_member_card_by_number(text,text);
create function public.vss_get_member_card_by_number(p_membership_no text,p_email text)
returns table(
 membership_no text,full_name text,branch text,semester text,phone text,
 membership_category text,photo_url text
)
language sql
stable
security definer
set search_path=public
as $$
 select m.membership_no,m.full_name,m.branch,m.semester,m.phone,m.membership_category,m.photo_url
 from public.vss_id_cards m
 where upper(m.membership_no)=upper(trim(coalesce(p_membership_no,'')))
   and lower(trim(m.email))=lower(trim(coalesce(p_email,'')))
 limit 1;
$$;
revoke all on function public.vss_get_member_card_by_number(text,text) from public;
grant execute on function public.vss_get_member_card_by_number(text,text) to anon,authenticated;

create or replace function public.vss_update_member_card(
 p_membership_no text,
 p_email text,
 p_full_name text,
 p_branch text,
 p_semester text,
 p_phone text,
 p_category text,
 p_photo_url text default null
)
returns table(
 membership_no text,full_name text,branch text,semester text,phone text,
 membership_category text,photo_url text
)
language plpgsql
security definer
set search_path=public
as $$
declare v_updated public.vss_id_cards%rowtype;
begin
 if length(trim(coalesce(p_membership_no,'')))=0
 or position('@' in coalesce(p_email,''))<2
 or length(trim(coalesce(p_full_name,'')))<2
 or length(trim(coalesce(p_branch,'')))<2
 or length(trim(coalesce(p_semester,'')))=0
 or length(regexp_replace(coalesce(p_phone,''),'\D','','g'))<10
 or length(trim(coalesce(p_category,'')))=0 then
  raise exception 'Please provide all required details in a valid format.';
 end if;

 update public.vss_id_cards as m
 set full_name=trim(p_full_name),
     branch=trim(p_branch),
     semester=trim(p_semester),
     phone=trim(p_phone),
     membership_category=trim(p_category),
     photo_url=coalesce(nullif(trim(coalesce(p_photo_url,'')),''),m.photo_url)
 where upper(m.membership_no)=upper(trim(p_membership_no))
   and lower(trim(m.email))=lower(trim(p_email))
 returning m.* into v_updated;

 if not found then
  raise exception 'VSS ID and registered email do not match.';
 end if;

 return query select v_updated.membership_no,v_updated.full_name,v_updated.branch,
  v_updated.semester,v_updated.phone,v_updated.membership_category,v_updated.photo_url;
exception when unique_violation then
 raise exception 'This mobile number is already registered with another VSS member.';
end;
$$;
revoke all on function public.vss_update_member_card(text,text,text,text,text,text,text,text) from public;
grant execute on function public.vss_update_member_card(text,text,text,text,text,text,text,text) to anon,authenticated;


-- VSS Admin Panel + Member Dashboard foundation
-- Run once in Supabase Dashboard -> SQL Editor.
-- Keeps public member registration and ID + registered-email access unchanged.

create table if not exists public.vss_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  category text not null default 'General',
  is_published boolean not null default true,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vss_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  event_date timestamptz,
  venue text not null default '',
  registration_url text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vss_announcements enable row level security;
alter table public.vss_events enable row level security;

drop policy if exists "VSS public can read published announcements" on public.vss_announcements;
create policy "VSS public can read published announcements"
on public.vss_announcements for select to anon, authenticated
using (is_published = true or lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com');

drop policy if exists "VSS admin can manage announcements" on public.vss_announcements;
create policy "VSS admin can manage announcements"
on public.vss_announcements for all to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com');

drop policy if exists "VSS public can read published events" on public.vss_events;
create policy "VSS public can read published events"
on public.vss_events for select to anon, authenticated
using (is_published = true or lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com');

drop policy if exists "VSS admin can manage events" on public.vss_events;
create policy "VSS admin can manage events"
on public.vss_events for all to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com');

-- Allow the existing VSS admin account to correct member details from the Admin Panel.
drop policy if exists "VSS admin can update members" on public.vss_id_cards;
create policy "VSS admin can update members"
on public.vss_id_cards for update to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'info.vsscommunity@gmail.com');

grant select, insert, update, delete on public.vss_announcements to authenticated;
grant select, insert, update, delete on public.vss_events to authenticated;
grant select on public.vss_announcements, public.vss_events to anon;
grant update on public.vss_id_cards to authenticated;
