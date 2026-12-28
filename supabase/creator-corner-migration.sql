-- VSS Creator Corner: persistent creator profiles and public portrait storage.
-- Run once in Supabase Dashboard -> SQL Editor AFTER admin-permission-management-migration.sql.
create table if not exists public.vss_creators (
 id uuid primary key default gen_random_uuid(),
 full_name text not null,
 category text not null default 'Creator',
 bio text not null default '',
 achievements text not null default '',
 email text not null default '',
 instagram_url text not null default '',
 youtube_url text not null default '',
 photo_url text not null,
 is_featured boolean not null default false,
 is_published boolean not null default false,
 sort_order integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint vss_creators_name_length check (char_length(trim(full_name)) between 2 and 100),
 constraint vss_creators_category_length check (char_length(trim(category)) between 2 and 60),
 constraint vss_creators_bio_length check (char_length(bio) <= 500),
 constraint vss_creators_achievements_length check (char_length(achievements) <= 800),
 constraint vss_creators_email_length check (char_length(email) <= 254),
 constraint vss_creators_photo_length check (char_length(photo_url) between 1 and 2048)
);
create index if not exists vss_creators_public_order_idx on public.vss_creators (is_published, is_featured desc, sort_order, created_at desc);
alter table public.vss_creators enable row level security;
grant select on public.vss_creators to anon, authenticated;
grant insert, update, delete on public.vss_creators to authenticated;
drop policy if exists "Public can view published VSS creators" on public.vss_creators;
drop policy if exists "VSS admins can view creator drafts" on public.vss_creators;
create policy "Public can view published VSS creators" on public.vss_creators for select to anon, authenticated using (is_published=true);
create policy "VSS admins can view creator drafts" on public.vss_creators for select to authenticated using (
 public.vss_admin_has_permission('creator.view') or public.vss_admin_has_permission('creator.manage') or public.vss_admin_has_permission('creator.publish') or public.vss_admin_has_permission('creator.delete')
);
drop policy if exists "VSS admins can add creators" on public.vss_creators;
create policy "VSS admins can add creators" on public.vss_creators for insert to authenticated with check (public.vss_admin_has_permission('creator.manage'));
drop policy if exists "VSS admins can edit or publish creators" on public.vss_creators;
create policy "VSS admins can edit creator profiles" on public.vss_creators for update to authenticated
 using (public.vss_admin_has_permission('creator.manage'))
 with check (public.vss_admin_has_permission('creator.manage'));

create or replace function public.vss_admin_set_creator_published(p_creator_id uuid,p_is_published boolean)
returns boolean language plpgsql security definer set search_path=public as $
begin
 if not public.vss_admin_has_permission('creator.publish') then
  raise exception 'Creator publishing permission required.';
 end if;
 update public.vss_creators set is_published=p_is_published,updated_at=now() where id=p_creator_id;
 if not found then raise exception 'Creator profile not found.'; end if;
 return true;
end;
$;
revoke all on function public.vss_admin_set_creator_published(uuid,boolean) from public;
grant execute on function public.vss_admin_set_creator_published(uuid,boolean) to authenticated;
drop policy if exists "VSS admins can delete creators" on public.vss_creators;
create policy "VSS admins can delete creators" on public.vss_creators for delete to authenticated using (public.vss_admin_has_permission('creator.delete'));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('vss-creator-portraits','vss-creator-portraits',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public can view VSS creator portraits" on storage.objects;
create policy "Public can view VSS creator portraits" on storage.objects for select using (bucket_id='vss-creator-portraits');
drop policy if exists "VSS admins can upload creator portraits" on storage.objects;
create policy "VSS admins can upload creator portraits" on storage.objects for insert to authenticated with check (bucket_id='vss-creator-portraits' and public.vss_admin_has_permission('creator.manage'));
drop policy if exists "VSS admins can replace creator portraits" on storage.objects;
create policy "VSS admins can replace creator portraits" on storage.objects for update to authenticated using (bucket_id='vss-creator-portraits' and public.vss_admin_has_permission('creator.manage')) with check (bucket_id='vss-creator-portraits' and public.vss_admin_has_permission('creator.manage'));
drop policy if exists "VSS admins can delete creator portraits" on storage.objects;
create policy "VSS admins can delete creator portraits" on storage.objects for delete to authenticated using (bucket_id='vss-creator-portraits' and (public.vss_admin_has_permission('creator.delete') or public.vss_admin_has_permission('creator.manage')));
create or replace function public.vss_admin_permission_catalog()
returns text[] language sql immutable as $$
 select array[
 'dashboard.view',
 'members.view','members.manage','members.verify','users.manage',
 'notices.view','notices.create','notices.edit','notices.publish','notices.delete',
 'events.view','events.manage','events.publish',
 'gallery.view','gallery.upload','gallery.publish','gallery.delete',
 'creator.view','creator.manage','creator.publish','creator.delete',
 'corecards.review'
 ]::text[];
$$;
revoke all on function public.vss_admin_permission_catalog() from public;
grant execute on function public.vss_admin_permission_catalog() to authenticated;
