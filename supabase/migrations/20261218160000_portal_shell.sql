-- Extra portal fields. No customer rows are inserted or updated.
-- Missing columns are added only. Existing checklist rows stay as they are.

alter table public.tenants
  add column if not exists trading_name text,
  add column if not exists accent text default '#F26B1D',
  add column if not exists sender_name text,
  add column if not exists street_address text,
  add column if not exists locality text,
  add column if not exists pack_emails text[] not null default '{}',
  add column if not exists cc_site_contact boolean not null default false,
  add column if not exists cc_me boolean not null default false;

alter table public.sites
  add column if not exists contact_email text;

alter table public.templates
  add column if not exists pack_emails text[] not null default '{}';

alter table public.candidates
  add column if not exists roster text,
  add column if not exists pay_rate text,
  add column if not exists recruiter text,
  add column if not exists bot_notes text;

alter table public.mobilisations
  add column if not exists consultant_name text,
  add column if not exists lead_name text,
  add column if not exists bot_notes text;

alter table public.mobilisation_items drop constraint if exists mobilisation_items_status_check;
alter table public.mobilisation_items
  add constraint mobilisation_items_status_check
  check (status in ('queued', 'in_progress', 'sent', 'viewed', 'done', 'needs_you', 'na'));

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null references public.mobilisations (id) on delete cascade,
  at timestamptz not null default now(),
  by_name text not null,
  channel text not null check (channel in ('call', 'sms', 'email', 'note')),
  note text not null,
  created_at timestamptz not null default now()
);

alter table public.contacts enable row level security;
alter table public.contacts force row level security;
revoke all on public.contacts from anon;
grant select, insert, update, delete on public.contacts to authenticated;

drop policy if exists contacts_select on public.contacts;
create policy contacts_select on public.contacts
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

drop policy if exists contacts_write on public.contacts;
create policy contacts_write on public.contacts
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

drop policy if exists contacts_update on public.contacts;
create policy contacts_update on public.contacts
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists contacts_delete on public.contacts;
create policy contacts_delete on public.contacts
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create or replace function public.save_tenant_logo(p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := public.current_tenant_id();
begin
  if (select public.current_app_role()) not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if tid is null or p_path is null or p_path !~ ('^' || tid::text || '/brand/logo\.(png|jpg|webp|svg)$') then
    raise exception 'logo';
  end if;
  update public.tenants
  set logo_path = p_path
  where id = tid;
end;
$$;

create or replace function public.save_company_setup(
  p_name text,
  p_trading text,
  p_abn text,
  p_acn text,
  p_phone text,
  p_street text,
  p_locality text,
  p_accent text,
  p_sender text,
  p_emails text[],
  p_cc_site boolean,
  p_cc_me boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := public.current_tenant_id();
  clean_name text := btrim(coalesce(p_name, ''));
  clean_abn text := regexp_replace(coalesce(p_abn, ''), '[^0-9]', '', 'g');
  clean_acn text := regexp_replace(coalesce(p_acn, ''), '[^0-9]', '', 'g');
  clean_phone text := btrim(coalesce(p_phone, ''));
  clean_street text := btrim(coalesce(p_street, ''));
  clean_locality text := btrim(coalesce(p_locality, ''));
  clean_accent text := upper(btrim(coalesce(p_accent, '#F26B1D')));
  emails text[] := coalesce(p_emails, '{}');
  first_email text := '';
  logo text;
begin
  if (select public.current_app_role()) not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if tid is null or char_length(clean_name) < 1 or char_length(clean_name) > 160 then
    raise exception 'name';
  end if;
  if clean_abn !~ '^[0-9]{11}$' or clean_acn !~ '^[0-9]{9}$' then
    raise exception 'numbers';
  end if;
  if clean_accent !~ '^#[0-9A-F]{6}$' or clean_accent not in ('#F26B1D', '#FFB547', '#7CC4FF', '#3DDC97', '#FF7AB6', '#FFFFFF') then
    raise exception 'accent';
  end if;
  if cardinality(emails) > 0 then
    first_email := lower(btrim(emails[1]));
  end if;
  select logo_path into logo from public.tenants where id = tid;
  update public.tenants
  set
    name = clean_name,
    trading_name = nullif(btrim(coalesce(p_trading, '')), ''),
    abn = clean_abn,
    acn = clean_acn,
    phone = clean_phone,
    street_address = clean_street,
    locality = clean_locality,
    business_address = btrim(clean_street || ' ' || clean_locality),
    accent = clean_accent,
    sender_name = nullif(btrim(coalesce(p_sender, '')), ''),
    pack_emails = emails,
    pack_email = nullif(first_email, ''),
    cc_site_contact = coalesce(p_cc_site, false),
    cc_me = coalesce(p_cc_me, false),
    setup_completed_at = case
      when logo is not null and char_length(clean_street) >= 4 and char_length(regexp_replace(clean_phone, '[^0-9]', '', 'g')) >= 8 and first_email ~ '^[^@]+@[^@]+\.[^@]+$'
        then coalesce(setup_completed_at, now())
      else setup_completed_at
    end
  where id = tid;
end;
$$;

revoke all on function public.save_company_setup(text, text, text, text, text, text, text, text, text, text[], boolean, boolean) from public, anon;
grant execute on function public.save_company_setup(text, text, text, text, text, text, text, text, text, text[], boolean, boolean) to authenticated;

do $$
begin
  if to_regclass('pg_publication') is not null and exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.mobilisations;
    exception when others then null;
    end;
    begin
      alter publication supabase_realtime add table public.mobilisation_items;
    exception when others then null;
    end;
    begin
      alter publication supabase_realtime add table public.mobilisation_events;
    exception when others then null;
    end;
  end if;
end $$;
