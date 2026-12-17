-- General mobilisation form. Structure only: no clients, candidates or answers.

alter table public.template_items
  add column if not exists form_fields jsonb not null default '[]'::jsonb;

alter table public.mobilisation_items
  add column if not exists form_fields jsonb not null default '[]'::jsonb;

alter table public.mobilisation_items
  add column if not exists master_key text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'template_items_form_fields_array') then
    alter table public.template_items
      add constraint template_items_form_fields_array check (jsonb_typeof(form_fields) = 'array');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mobilisation_items_form_fields_array') then
    alter table public.mobilisation_items
      add constraint mobilisation_items_form_fields_array check (jsonb_typeof(form_fields) = 'array');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mobilisation_items_master_key_len') then
    alter table public.mobilisation_items
      add constraint mobilisation_items_master_key_len check (master_key is null or char_length(master_key) between 1 and 40);
  end if;
end $$;

create table if not exists public.form_masters (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.tenants (id) on delete cascade,
  definition jsonb not null,
  updated_at timestamptz not null default now(),
  constraint form_masters_definition_object check (jsonb_typeof(definition) = 'object'),
  constraint form_masters_definition_len check (char_length(definition::text) <= 80000)
);

alter table public.form_masters enable row level security;
alter table public.form_masters force row level security;

revoke all on public.form_masters from anon, public;
grant select, insert, update, delete on public.form_masters to authenticated;

drop policy if exists form_masters_select on public.form_masters;
create policy form_masters_select on public.form_masters
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

drop policy if exists form_masters_insert on public.form_masters;
create policy form_masters_insert on public.form_masters
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

drop policy if exists form_masters_update on public.form_masters;
create policy form_masters_update on public.form_masters
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

drop policy if exists form_masters_delete on public.form_masters;
create policy form_masters_delete on public.form_masters
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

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
    item_order, title, actor, requires_document, kind, form_fields
  )
  select
    tid, mob, id, section_label, section_order, item_order, title, actor, requires_document, kind, form_fields
  from public.template_items
  where template_id = p_template
    and tenant_id = tid
  order by section_order, item_order;
  return mob;
end;
$$;

drop trigger if exists audit_form_masters on public.form_masters;
create trigger audit_form_masters
  after insert or update or delete on public.form_masters
  for each row execute function public.write_audit();
