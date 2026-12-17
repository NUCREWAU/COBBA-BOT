alter table public.documents
  add column if not exists source_paths text[] not null default '{}',
  add column if not exists page_edits jsonb not null default '[]'::jsonb;

create or replace function public.finish_checklist_file(
  p_item uuid,
  p_document uuid,
  p_path text,
  p_file_name text,
  p_bytes integer,
  p_sources text[],
  p_edits jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  item public.mobilisation_items%rowtype;
  source text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'not allowed';
  end if;
  select * into item from public.mobilisation_items where id = p_item;
  if item.id is null or p_document is null then
    raise exception 'not allowed';
  end if;
  if exists (
    select 1 from public.documents
    where id = p_document
      and mobilisation_item_id is distinct from item.id
  ) then
    raise exception 'not allowed';
  end if;
  if p_bytes is null or p_bytes <= 0 or p_bytes > 10485760 then
    raise exception 'not allowed';
  end if;
  if p_path is null
     or p_path not like (item.tenant_id::text || '/%')
     or position('..' in p_path) > 0
     or char_length(p_path) > 400 then
    raise exception 'not allowed';
  end if;
  if p_file_name is null or char_length(btrim(p_file_name)) = 0 or char_length(p_file_name) > 180 then
    raise exception 'not allowed';
  end if;
  if p_sources is null or cardinality(p_sources) < 1 or cardinality(p_sources) > 8 then
    raise exception 'not allowed';
  end if;
  foreach source in array p_sources loop
    if source not like (item.tenant_id::text || '/%')
       or position('..' in source) > 0
       or char_length(source) > 400 then
      raise exception 'not allowed';
    end if;
  end loop;
  if jsonb_typeof(coalesce(p_edits, '[]'::jsonb)) <> 'array' then
    raise exception 'not allowed';
  end if;

  insert into public.documents (
    id, tenant_id, mobilisation_item_id, storage_path, file_name, mime_type, byte_size, source_paths, page_edits
  ) values (
    p_document,
    item.tenant_id,
    item.id,
    p_path,
    left(p_file_name, 180),
    'application/pdf',
    p_bytes,
    p_sources,
    coalesce(p_edits, '[]'::jsonb)
  )
  on conflict (id) do update set
    storage_path = excluded.storage_path,
    file_name = excluded.file_name,
    mime_type = 'application/pdf',
    byte_size = excluded.byte_size,
    source_paths = excluded.source_paths,
    page_edits = excluded.page_edits;

  update public.mobilisation_items
  set status = 'done',
      viewed_at = coalesce(viewed_at, now()),
      sent_at = coalesce(sent_at, now())
  where id = item.id;

  return p_document;
end;
$$;

create or replace function public.candidate_files(p_token text)
returns table (document_id uuid, item_id uuid, file_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  mob public.mobilisations%rowtype;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 80 then
    return;
  end if;
  select * into mob from public.mobilisations where access_token = p_token;
  if mob.id is null or mob.run_state in ('archived', 'draft') then
    return;
  end if;
  return query
  select d.id, d.mobilisation_item_id, d.file_name
  from public.documents d
  join public.mobilisation_items i on i.id = d.mobilisation_item_id
  where i.mobilisation_id = mob.id
  order by d.created_at desc;
end;
$$;

create or replace function public.log_mobilisation_pass(
  p_mobilisation uuid,
  p_note text,
  p_steps jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  mob public.mobilisations%rowtype;
begin
  select * into mob from public.mobilisations where id = p_mobilisation;
  if mob.id is null then
    return;
  end if;
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    if auth.uid() is null or mob.tenant_id is distinct from public.current_tenant_id() then
      raise exception 'not allowed';
    end if;
    if (select public.current_app_role()) not in ('owner', 'admin', 'staff') then
      raise exception 'not allowed';
    end if;
  end if;
  insert into public.audit_log (tenant_id, actor_id, action, entity, entity_id, detail)
  values (
    mob.tenant_id,
    auth.uid(),
    'pass',
    'mobilisations',
    mob.id,
    jsonb_build_object('note', left(coalesce(p_note, ''), 180), 'steps', coalesce(p_steps, '[]'::jsonb))
  );
end;
$$;

revoke all on function public.finish_checklist_file(uuid, uuid, text, text, integer, text[], jsonb) from public, anon, authenticated;
grant execute on function public.finish_checklist_file(uuid, uuid, text, text, integer, text[], jsonb) to service_role;

revoke all on function public.candidate_files(text) from public;
grant execute on function public.candidate_files(text) to anon, authenticated;

revoke all on function public.log_mobilisation_pass(uuid, text, jsonb) from public;
grant execute on function public.log_mobilisation_pass(uuid, text, jsonb) to authenticated, service_role;
