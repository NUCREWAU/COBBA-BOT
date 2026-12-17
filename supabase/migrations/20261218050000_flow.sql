-- Naming, referee outreach and the live mobilisation timeline.
-- No customers, candidates or referees are inserted.

alter table public.tenants
  add column if not exists document_name_pattern text not null default '{SURNAME}, {First} - {Document}.pdf';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tenants_document_name_pattern_len'
  ) then
    alter table public.tenants
      add constraint tenants_document_name_pattern_len check (char_length(document_name_pattern) between 3 and 180);
  end if;
end $$;

create or replace function public.save_document_pattern(p_pattern text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select public.current_app_role()) not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if p_pattern is null or char_length(p_pattern) < 3 or char_length(p_pattern) > 180 or p_pattern ~ '[\\/]' or position('..' in p_pattern) > 0 then
    raise exception 'pattern';
  end if;
  update public.tenants
  set document_name_pattern = p_pattern
  where id = (select public.current_tenant_id());
end;
$$;

revoke all on function public.save_document_pattern(text) from public, anon;
grant execute on function public.save_document_pattern(text) to authenticated;

create table if not exists public.referees (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 80),
  surname text not null check (char_length(surname) between 1 and 80),
  company text not null check (char_length(company) between 1 and 160),
  position_title text not null check (char_length(position_title) between 1 and 160),
  email text check (email is null or char_length(email) <= 200),
  mobile text check (mobile is null or char_length(mobile) <= 40),
  created_at timestamptz not null default now()
);

create table if not exists public.reference_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null references public.mobilisations (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  referee_id uuid not null references public.referees (id) on delete cascade,
  token text not null unique check (char_length(token) between 20 and 80),
  sent_at timestamptz,
  held_at timestamptz,
  nudge_count integer not null default 0 check (nudge_count between 0 and 3),
  last_nudged_at timestamptz,
  submitted_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  storage_path text,
  file_name text check (file_name is null or char_length(file_name) <= 180),
  created_at timestamptz not null default now(),
  unique (mobilisation_id, referee_id)
);

create table if not exists public.mobilisation_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null references public.mobilisations (id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 40),
  detail text not null check (char_length(detail) between 1 and 240),
  created_at timestamptz not null default now()
);

create index if not exists referees_candidate_idx on public.referees (candidate_id, created_at);
create index if not exists reference_requests_mobilisation_idx on public.reference_requests (mobilisation_id);
create index if not exists mobilisation_events_mobilisation_idx on public.mobilisation_events (mobilisation_id, created_at);

alter table public.referees enable row level security;
alter table public.referees force row level security;
alter table public.reference_requests enable row level security;
alter table public.reference_requests force row level security;
alter table public.mobilisation_events enable row level security;
alter table public.mobilisation_events force row level security;

grant select, insert, update on public.referees to authenticated;
grant select, insert, update on public.reference_requests to authenticated;
grant select, insert on public.mobilisation_events to authenticated;

drop policy if exists referees_select on public.referees;
create policy referees_select on public.referees
  for select to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists referees_insert on public.referees;
create policy referees_insert on public.referees
  for insert to authenticated
  with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists referees_update on public.referees;
create policy referees_update on public.referees
  for update to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'))
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists reference_requests_select on public.reference_requests;
create policy reference_requests_select on public.reference_requests
  for select to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists reference_requests_insert on public.reference_requests;
create policy reference_requests_insert on public.reference_requests
  for insert to authenticated
  with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists reference_requests_update on public.reference_requests;
create policy reference_requests_update on public.reference_requests
  for update to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'))
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists mobilisation_events_select on public.mobilisation_events;
create policy mobilisation_events_select on public.mobilisation_events
  for select to authenticated
  using (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

drop policy if exists mobilisation_events_insert on public.mobilisation_events;
create policy mobilisation_events_insert on public.mobilisation_events
  for insert to authenticated
  with check (tenant_id = (select public.current_tenant_id()) and (select public.current_app_role()) in ('owner', 'admin', 'staff'));

do $$
declare
  table_name text;
begin
  foreach table_name in array array['referees', 'reference_requests', 'mobilisation_events']
  loop
    execute format('drop trigger if exists audit_%I on public.%I', table_name, table_name);
    execute format(
      'create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.write_audit()',
      table_name,
      table_name
    );
  end loop;
end $$;
