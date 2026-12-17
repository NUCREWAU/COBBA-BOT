-- Tighten setup-table writes to owners and admins, and add the blank-platform actions.
-- No rows are inserted.

do $$
declare
  tbl text;
begin
  foreach tbl in array array['clients', 'sites', 'roles', 'templates', 'template_items']
  loop
    execute format('drop policy if exists %I on public.%I', tbl || '_all', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_select', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_insert', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_update', tbl);
    execute format('drop policy if exists %I on public.%I', tbl || '_delete', tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in (''owner'', ''admin'', ''staff''))',
      tbl || '_select',
      tbl
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in (''owner'', ''admin''))',
      tbl || '_insert',
      tbl
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in (''owner'', ''admin'')) with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in (''owner'', ''admin''))',
      tbl || '_update',
      tbl
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in (''owner'', ''admin''))',
      tbl || '_delete',
      tbl
    );
  end loop;
end $$;

create or replace function public.start_mobilisation(
  p_candidate uuid,
  p_template uuid,
  p_start date
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  mob uuid;
  tid uuid := public.current_tenant_id();
  cname text;
  sname text;
  rname text;
begin
  if (select public.current_app_role()) not in ('owner', 'admin', 'staff') then
    raise exception 'not allowed';
  end if;
  if tid is null then
    raise exception 'not allowed';
  end if;
  select cl.name, si.name, ro.name
    into cname, sname, rname
  from public.templates t
  join public.clients cl on cl.id = t.client_id and cl.tenant_id = t.tenant_id
  join public.sites si on si.id = t.site_id and si.tenant_id = t.tenant_id
  join public.roles ro on ro.id = t.role_id and ro.tenant_id = t.tenant_id
  where t.id = p_template
    and t.tenant_id = tid;
  if cname is null then
    raise exception 'not allowed';
  end if;
  if not exists (
    select 1 from public.candidates
    where id = p_candidate and tenant_id = tid
  ) then
    raise exception 'not allowed';
  end if;
  insert into public.mobilisations (
    tenant_id, candidate_id, template_id, client_name, site_name, role_name, start_on
  )
  values (tid, p_candidate, p_template, cname, sname, rname, p_start)
  returning id into mob;
  insert into public.mobilisation_items (
    tenant_id, mobilisation_id, template_item_id, section_label, section_order,
    item_order, title, actor, requires_document, kind
  )
  select
    tid, mob, id, section_label, section_order, item_order, title, actor, requires_document, kind
  from public.template_items
  where template_id = p_template
    and tenant_id = tid
  order by section_order, item_order;
  return mob;
end;
$$;

create or replace function public.attach_document(
  p_item uuid,
  p_path text,
  p_file_name text,
  p_mime text,
  p_bytes integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  item public.mobilisation_items%rowtype;
  doc uuid;
  allowed boolean := false;
begin
  if (select auth.uid()) is null then
    raise exception 'not allowed';
  end if;
  select * into item from public.mobilisation_items where id = p_item;
  if item.id is null or item.tenant_id is distinct from public.current_tenant_id() then
    raise exception 'not allowed';
  end if;
  if (select public.current_app_role()) in ('owner', 'admin', 'staff') then
    allowed := true;
  elsif exists (
    select 1
    from public.mobilisations m
    join public.candidates c on c.id = m.candidate_id
    where m.id = item.mobilisation_id
      and c.user_id = (select auth.uid())
      and c.tenant_id = item.tenant_id
  ) then
    allowed := true;
  end if;
  if not allowed then
    raise exception 'not allowed';
  end if;
  if p_bytes is null or p_bytes <= 0 or p_bytes > 10485760 then
    raise exception 'not allowed';
  end if;
  if p_path is null or p_path not like (item.tenant_id::text || '/%') or char_length(p_path) > 400 then
    raise exception 'not allowed';
  end if;
  if p_mime is null or char_length(p_mime) > 120 or char_length(coalesce(p_file_name, '')) = 0 then
    raise exception 'not allowed';
  end if;
  insert into public.documents (tenant_id, mobilisation_item_id, storage_path, file_name, mime_type, byte_size)
  values (item.tenant_id, item.id, p_path, left(p_file_name, 180), p_mime, p_bytes)
  returning id into doc;
  update public.mobilisation_items
  set status = 'needs_you'
  where id = item.id
    and status = 'queued';
  return doc;
end;
$$;

create table if not exists public.sms_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code_hash text not null,
  user_id uuid,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists sms_codes_phone_idx on public.sms_codes (phone, created_at desc);

alter table public.sms_codes enable row level security;
alter table public.sms_codes force row level security;
revoke all on public.sms_codes from anon, authenticated;

create or replace function public.store_sms_code(p_phone text, p_code_hash text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  clean text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  matches int := 0;
  uid uuid;
  recent int := 0;
begin
  if char_length(clean) < 8 or char_length(coalesce(p_code_hash, '')) < 64 then
    return false;
  end if;
  select count(*) into recent
  from public.sms_codes
  where phone = clean
    and created_at > now() - interval '1 hour';
  if recent >= 5 then
    raise exception 'rate limited';
  end if;
  select count(*) into matches
  from public.candidates
  where regexp_replace(coalesce(phone, ''), '[^0-9+]', '', 'g') = clean
    and user_id is not null;
  if matches = 1 then
    select user_id into uid
    from public.candidates
    where regexp_replace(coalesce(phone, ''), '[^0-9+]', '', 'g') = clean
      and user_id is not null
    limit 1;
  end if;
  insert into public.sms_codes (phone, code_hash, user_id, expires_at)
  values (clean, p_code_hash, uid, now() + interval '10 minutes');
  return uid is not null;
end;
$$;

create or replace function public.consume_sms_code(p_phone text, p_code_hash text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  uid uuid;
begin
  update public.sms_codes
  set used_at = now()
  where id = (
    select id
    from public.sms_codes
    where phone = clean
      and code_hash = p_code_hash
      and user_id is not null
      and used_at is null
      and expires_at > now()
    order by created_at desc
    limit 1
  )
  returning user_id into uid;
  return uid;
end;
$$;

revoke all on function public.start_mobilisation(uuid, uuid, date) from public;
revoke all on function public.attach_document(uuid, text, text, text, integer) from public;
revoke all on function public.store_sms_code(text, text) from public;
revoke all on function public.consume_sms_code(text, text) from public;
grant execute on function public.start_mobilisation(uuid, uuid, date) to authenticated;
grant execute on function public.attach_document(uuid, text, text, text, integer) to authenticated;
grant execute on function public.store_sms_code(text, text) to anon, authenticated;
grant execute on function public.consume_sms_code(text, text) to anon, authenticated;
