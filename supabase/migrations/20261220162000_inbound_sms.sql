-- Candidate SMS replies land on the mobilisation timeline.
-- provider_key deduplicates Kudosity retries.
create table if not exists public.inbound_sms (
  id uuid primary key default gen_random_uuid(),
  provider_key text not null check (char_length(provider_key) between 1 and 180),
  mobile text not null check (char_length(mobile) between 8 and 20),
  destination text check (destination is null or char_length(destination) <= 20),
  body text not null check (char_length(body) between 1 and 1600),
  received_at timestamptz not null default now(),
  tenant_id uuid references public.tenants (id) on delete set null,
  candidate_id uuid references public.candidates (id) on delete set null,
  mobilisation_id uuid references public.mobilisations (id) on delete set null,
  matched boolean not null default false,
  created_at timestamptz not null default now(),
  unique (provider_key)
);

create index if not exists inbound_sms_mobilisation_idx on public.inbound_sms (mobilisation_id, received_at desc);

alter table public.inbound_sms enable row level security;
alter table public.inbound_sms force row level security;
revoke all on public.inbound_sms from anon;
grant select on public.inbound_sms to authenticated;
grant select, insert, update on public.inbound_sms to service_role;

drop policy if exists inbound_sms_select on public.inbound_sms;
create policy inbound_sms_select on public.inbound_sms
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );
