-- VSS registration category hardening.
-- Public sign-up may choose ordinary membership types only.
-- Committee/core designations must be assigned by an authorised VSS administrator.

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
