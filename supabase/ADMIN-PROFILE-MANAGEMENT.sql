-- VSS admin profile management: self-edit identity, Main Admin manages all accounts.
alter table public.vss_admin_accounts
  add column if not exists designation text not null default 'Department Administrator',
  add column if not exists photo_url text,
  add column if not exists updated_at timestamptz not null default now();

-- Allow profile photo uploads only to the authenticated user's own admin-profiles/<uuid>-... path.
drop policy if exists "VSS permission storage upload" on storage.objects;
create policy "VSS permission storage upload" on storage.objects as restrictive for insert to authenticated
with check (
  bucket_id <> 'vss-event-gallery'
  or public.vss_admin_has_permission('gallery.upload')
  or (bucket_id = 'vss-event-gallery' and name like 'admin-profiles/' || auth.uid()::text || '-%')
);
drop policy if exists "VSS admin self profile photo upload" on storage.objects;
create policy "VSS admin self profile photo upload" on storage.objects for insert to authenticated
with check (bucket_id='vss-event-gallery' and name like 'admin-profiles/' || auth.uid()::text || '-%');
