-- White-label custom domains and short candidate/referee links.
-- Safe to run more than once. Existing 32-character tokens stay valid.

alter table public.tenants add column if not exists custom_domain text;
alter table public.tenants add column if not exists domain_verified_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tenants_custom_domain_key'
      and conrelid = 'public.tenants'::regclass
  ) then
    alter table public.tenants
      add constraint tenants_custom_domain_key unique (custom_domain);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tenants_custom_domain_format'
      and conrelid = 'public.tenants'::regclass
  ) then
    alter table public.tenants
      add constraint tenants_custom_domain_format check (
        custom_domain is null
        or (
          custom_domain = lower(custom_domain)
          and custom_domain !~ '[[:space:]/]'
          and char_length(custom_domain) between 4 and 253
        )
      );
  end if;
end $$;

alter table public.reference_requests drop constraint if exists reference_requests_token_check;
alter table public.reference_requests
  add constraint reference_requests_token_check
  check (char_length(token) >= 6 and char_length(token) <= 80);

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
  if p_token is null or char_length(p_token) < 6 or char_length(p_token) > 80 then
    return;
  end if;
  select * into mob from public.mobilisations where access_token = p_token;
  if mob.id is null or mob.run_state = 'archived' then
    return;
  end if;
  if mob.run_state in ('running', 'paused', 'complete') then
    update public.mobilisation_items as items
    set status = 'viewed',
        viewed_at = coalesce(items.viewed_at, now())
    where items.mobilisation_id = mob.id
      and items.status = 'sent';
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

create or replace function public.candidate_files(p_token text)
returns table (document_id uuid, item_id uuid, file_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  mob public.mobilisations%rowtype;
begin
  if p_token is null or char_length(p_token) < 6 or char_length(p_token) > 80 then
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
