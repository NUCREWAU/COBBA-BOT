alter table public.mobilisations
  add column if not exists run_state text not null default 'draft',
  add column if not exists deployed_at timestamptz,
  add column if not exists paused_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists last_tick_at timestamptz,
  add column if not exists pack_sent_at timestamptz,
  add column if not exists access_token text;

alter table public.mobilisations drop constraint if exists mobilisations_run_state_check;
alter table public.mobilisations
  add constraint mobilisations_run_state_check
  check (run_state in ('draft', 'running', 'paused', 'archived', 'complete'));

create unique index if not exists mobilisations_access_token_key
  on public.mobilisations (access_token)
  where access_token is not null;

create index if not exists mobilisations_run_state_idx on public.mobilisations (run_state);

alter table public.mobilisation_items drop constraint if exists mobilisation_items_status_check;
alter table public.mobilisation_items
  add constraint mobilisation_items_status_check
  check (status in ('queued', 'in_progress', 'sent', 'viewed', 'done', 'needs_you'));

alter table public.mobilisation_items
  add column if not exists nudge_count integer not null default 0,
  add column if not exists last_nudged_at timestamptz,
  add column if not exists sent_at timestamptz,
  add column if not exists viewed_at timestamptz;

drop policy if exists outbox_update on public.outbox;
create policy outbox_update on public.outbox
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create or replace function public.write_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rec_id uuid;
  tid uuid;
  cols text[];
begin
  if tg_op = 'DELETE' then
    rec_id := old.id;
    tid := old.tenant_id;
  else
    rec_id := new.id;
    tid := new.tenant_id;
  end if;
  if tg_op = 'UPDATE' then
    select coalesce(array_agg(n.key), '{}')
      into cols
    from jsonb_each(to_jsonb(new)) as n(key, value)
    where to_jsonb(old)->n.key is distinct from n.value
      and n.key not in (
        'phone', 'email', 'full_name', 'note', 'body', 'recipient', 'detail', 'file_name', 'access_token'
      );
  end if;
  insert into public.audit_log (tenant_id, actor_id, action, entity, entity_id, detail)
  values (
    tid,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    rec_id,
    case when cols is null then '{}'::jsonb else jsonb_build_object('columns', to_jsonb(cols)) end
  );
  return coalesce(new, old);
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
  set status = 'in_progress',
      viewed_at = coalesce(viewed_at, now())
  where id = item.id
    and status in ('queued', 'sent', 'viewed', 'in_progress');
  return doc;
end;
$$;

create or replace function public.open_candidate_link(p_token text)
returns table (
  item_id uuid,
  title text,
  section_label text,
  kind text,
  status text,
  requires_document boolean
)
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
  if mob.id is null or mob.run_state = 'archived' then
    return;
  end if;
  if mob.run_state in ('running', 'paused', 'complete') then
    update public.mobilisation_items
    set status = 'viewed',
        viewed_at = coalesce(viewed_at, now())
    where mobilisation_id = mob.id
      and status = 'sent';
  end if;
  return query
  select i.id, i.title, i.section_label, i.kind, i.status, i.requires_document
  from public.mobilisation_items i
  where i.mobilisation_id = mob.id
  order by i.section_order, i.item_order;
end;
$$;

revoke all on function public.open_candidate_link(text) from public;
grant execute on function public.open_candidate_link(text) to anon, authenticated;
