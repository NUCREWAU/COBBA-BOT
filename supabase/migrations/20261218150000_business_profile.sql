-- Business profile fields for the gated Stage 1 setup.
-- Exact columns: name, logo_path, business_address, abn, acn, phone, pack_email, setup_completed_at.
-- No customer rows are inserted or updated.

alter table public.tenants
  add column if not exists business_address text,
  add column if not exists abn text,
  add column if not exists acn text,
  add column if not exists phone text,
  add column if not exists pack_email text,
  add column if not exists setup_completed_at timestamptz;

create or replace function public.save_business_profile(
  p_name text,
  p_address text,
  p_abn text,
  p_acn text,
  p_phone text,
  p_pack_email text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := public.current_tenant_id();
  clean_name text := btrim(coalesce(p_name, ''));
  clean_address text := btrim(coalesce(p_address, ''));
  clean_abn text := regexp_replace(coalesce(p_abn, ''), '[^0-9]', '', 'g');
  clean_acn text := regexp_replace(coalesce(p_acn, ''), '[^0-9]', '', 'g');
  clean_phone text := btrim(coalesce(p_phone, ''));
  clean_email text := lower(btrim(coalesce(p_pack_email, '')));
  logo text;
begin
  if (select public.current_app_role()) not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if tid is null then
    raise exception 'not allowed';
  end if;
  if char_length(clean_name) < 1 or char_length(clean_name) > 160 then
    raise exception 'name';
  end if;
  if char_length(clean_address) < 4 or char_length(clean_address) > 240 then
    raise exception 'address';
  end if;
  if clean_abn !~ '^[0-9]{11}$' then
    raise exception 'abn';
  end if;
  if clean_acn !~ '^[0-9]{9}$' then
    raise exception 'acn';
  end if;
  if char_length(clean_phone) < 8 or char_length(clean_phone) > 40 then
    raise exception 'phone';
  end if;
  if char_length(clean_email) < 5 or char_length(clean_email) > 200 or clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'email';
  end if;
  select logo_path into logo from public.tenants where id = tid;
  update public.tenants
  set
    name = clean_name,
    business_address = clean_address,
    abn = clean_abn,
    acn = clean_acn,
    phone = clean_phone,
    pack_email = clean_email,
    setup_completed_at = case
      when logo is not null and char_length(logo) > 0 then coalesce(setup_completed_at, now())
      else setup_completed_at
    end
  where id = tid;
end;
$$;

revoke all on function public.save_business_profile(text, text, text, text, text, text) from public, anon;
grant execute on function public.save_business_profile(text, text, text, text, text, text) to authenticated;

create or replace function public.save_tenant_logo(p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := public.current_tenant_id();
  ready boolean;
begin
  if (select public.current_app_role()) not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if tid is null or p_path is null or p_path !~ ('^' || tid::text || '/brand/logo\.(png|jpg|webp)$') then
    raise exception 'logo';
  end if;
  update public.tenants
  set logo_path = p_path
  where id = tid;
  select
    char_length(btrim(coalesce(name, ''))) > 0
    and char_length(btrim(coalesce(business_address, ''))) >= 4
    and regexp_replace(coalesce(abn, ''), '[^0-9]', '', 'g') ~ '^[0-9]{11}$'
    and regexp_replace(coalesce(acn, ''), '[^0-9]', '', 'g') ~ '^[0-9]{9}$'
    and char_length(btrim(coalesce(phone, ''))) >= 8
    and coalesce(pack_email, '') like '%@%'
  into ready
  from public.tenants
  where id = tid;
  if ready then
    update public.tenants
    set setup_completed_at = coalesce(setup_completed_at, now())
    where id = tid;
  end if;
end;
$$;
