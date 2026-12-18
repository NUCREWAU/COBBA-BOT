-- Tenant logo for the white-labeled onboarding portal.
-- No logo files or customer rows are inserted.

alter table public.tenants
  add column if not exists logo_path text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'tenants_logo_path_len'
  ) then
    alter table public.tenants
      add constraint tenants_logo_path_len check (logo_path is null or char_length(logo_path) between 8 and 240);
  end if;
end $$;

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
  if tid is null or p_path is null or p_path !~ ('^' || tid::text || '/brand/logo\.(png|jpg|webp)$') then
    raise exception 'logo';
  end if;
  update public.tenants
  set logo_path = p_path
  where id = tid;
end;
$$;

revoke all on function public.save_tenant_logo(text) from public, anon;
grant execute on function public.save_tenant_logo(text) to authenticated;
