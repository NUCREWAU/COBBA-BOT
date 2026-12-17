-- Native PDF templates and in-app signatures. Structure only: no customers, documents or answers.

alter table public.template_items
  add column if not exists stage integer not null default 2;

alter table public.mobilisation_items
  add column if not exists stage integer not null default 2;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'template_items_stage_range') then
    alter table public.template_items
      add constraint template_items_stage_range check (stage between 1 and 3);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'mobilisation_items_stage_range') then
    alter table public.mobilisation_items
      add constraint mobilisation_items_stage_range check (stage between 1 and 3);
  end if;
end $$;

create table if not exists public.sign_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  category text not null check (category in ('Employment Contract', 'Letter of Offer', 'Site Form', 'Declaration', 'Other')),
  storage_path text not null check (char_length(storage_path) between 1 and 400),
  page_count integer not null check (page_count between 1 and 30),
  page_dimensions jsonb not null,
  source_sha256 text not null check (char_length(source_sha256) = 64),
  fields jsonb not null default '[]'::jsonb,
  status text not null default 'ready' check (status in ('draft', 'ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sign_templates_dimensions_array check (jsonb_typeof(page_dimensions) = 'array'),
  constraint sign_templates_fields_array check (jsonb_typeof(fields) = 'array')
);

alter table public.template_items
  add column if not exists sign_template_id uuid references public.sign_templates (id) on delete set null;

alter table public.mobilisation_items
  add column if not exists sign_template_id uuid references public.sign_templates (id) on delete set null;

create table if not exists public.sign_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null references public.mobilisations (id) on delete cascade,
  mobilisation_item_id uuid not null unique references public.mobilisation_items (id) on delete cascade,
  sign_template_id uuid not null references public.sign_templates (id) on delete restrict,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  field_values jsonb not null default '{}'::jsonb,
  signature_data text check (signature_data is null or char_length(signature_data) <= 200000),
  initials_data text check (initials_data is null or char_length(initials_data) <= 200000),
  consent_text text check (consent_text is null or char_length(consent_text) <= 500),
  signer_ip text check (signer_ip is null or char_length(signer_ip) <= 80),
  user_agent text check (user_agent is null or char_length(user_agent) <= 400),
  signed_at timestamptz,
  original_sha256 text check (original_sha256 is null or char_length(original_sha256) = 64),
  signed_sha256 text check (signed_sha256 is null or char_length(signed_sha256) = 64),
  signed_storage_path text check (signed_storage_path is null or char_length(signed_storage_path) <= 400),
  file_name text check (file_name is null or char_length(file_name) <= 180),
  created_at timestamptz not null default now(),
  constraint sign_requests_values_object check (jsonb_typeof(field_values) = 'object')
);

create index if not exists sign_templates_tenant_idx on public.sign_templates (tenant_id, created_at desc);
create index if not exists sign_requests_mobilisation_idx on public.sign_requests (mobilisation_id);

alter table public.sign_templates enable row level security;
alter table public.sign_templates force row level security;
alter table public.sign_requests enable row level security;
alter table public.sign_requests force row level security;

revoke all on public.sign_templates from anon, public;
revoke all on public.sign_requests from anon, public;
grant select, insert, update, delete on public.sign_templates to authenticated;
grant select, insert, update on public.sign_requests to authenticated;

drop policy if exists sign_templates_select on public.sign_templates;
create policy sign_templates_select on public.sign_templates
  for select to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists sign_templates_write on public.sign_templates;
create policy sign_templates_write on public.sign_templates
  for all to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin'))
  with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin'));

drop policy if exists sign_requests_select on public.sign_requests;
create policy sign_requests_select on public.sign_requests
  for select to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists sign_requests_insert on public.sign_requests;
create policy sign_requests_insert on public.sign_requests
  for insert to authenticated
  with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists sign_requests_update on public.sign_requests;
create policy sign_requests_update on public.sign_requests
  for update to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'))
  with check (tenant_id = (select public.current_tenant_id()));

do $$
declare
  table_name text;
begin
  foreach table_name in array array['sign_templates', 'sign_requests']
  loop
    execute format('drop trigger if exists audit_%I on public.%I', table_name, table_name);
    execute format(
      'create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.write_audit()',
      table_name,
      table_name
    );
  end loop;
end $$;

do $$
declare
  constraint_name name;
begin
  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.mobilisation_events'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%detail%'
  loop
    execute format('alter table public.mobilisation_events drop constraint %I', constraint_name);
  end loop;
  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.outbox'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%body%'
  loop
    execute format('alter table public.outbox drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.mobilisation_events
  add constraint mobilisation_events_detail_len check (char_length(detail) between 1 and 4000);

alter table public.outbox
  add constraint outbox_body_len check (char_length(body) between 1 and 4000);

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
    item_order, title, actor, requires_document, kind, form_fields, stage, sign_template_id
  )
  select
    tid, mob, id, section_label, section_order, item_order, title, actor, requires_document, kind, form_fields, stage, sign_template_id
  from public.template_items
  where template_id = p_template
    and tenant_id = tid
  order by stage, section_order, item_order;
  return mob;
end;
$$;
