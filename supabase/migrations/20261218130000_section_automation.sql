-- Per-section automation switches for templates.
-- Existing template_items rows are not changed. A missing row means automation stays on.

create table if not exists public.template_section_automation (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  template_id uuid not null references public.templates (id) on delete cascade,
  section_order integer not null check (section_order >= 0 and section_order < 100),
  section_label text not null check (char_length(section_label) between 1 and 80),
  automate boolean not null default true,
  created_at timestamptz not null default now(),
  unique (template_id, section_order, section_label)
);

create index if not exists template_section_automation_template_idx
  on public.template_section_automation (template_id, section_order);

alter table public.template_section_automation enable row level security;
alter table public.template_section_automation force row level security;

grant select, insert, update, delete on public.template_section_automation to authenticated;

create policy template_section_automation_select on public.template_section_automation
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy template_section_automation_insert on public.template_section_automation
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy template_section_automation_update on public.template_section_automation
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy template_section_automation_delete on public.template_section_automation
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );
