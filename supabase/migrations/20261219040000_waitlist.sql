-- Public waitlist. Inserts go through submit_waitlist only.
-- No read policy: the anon key cannot list these rows.

create table if not exists public.waitlist_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 200),
  full_name text check (full_name is null or char_length(full_name) between 1 and 120),
  company text check (company is null or char_length(company) between 1 and 160),
  created_at timestamptz not null default now()
);

alter table public.waitlist_leads enable row level security;
revoke all on table public.waitlist_leads from anon, authenticated;

create index if not exists waitlist_leads_email_created_idx
  on public.waitlist_leads (lower(email), created_at desc);

create or replace function public.submit_waitlist(
  p_email text,
  p_full_name text,
  p_company text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  clean_email text := lower(trim(coalesce(p_email, '')));
  clean_name text := nullif(trim(coalesce(p_full_name, '')), '');
  clean_company text := nullif(trim(coalesce(p_company, '')), '');
  recent int;
begin
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(clean_email) > 200 then
    raise exception 'invalid waitlist';
  end if;
  if clean_name is not null and char_length(clean_name) > 120 then
    raise exception 'invalid waitlist';
  end if;
  if clean_company is not null and char_length(clean_company) > 160 then
    raise exception 'invalid waitlist';
  end if;

  select count(*) into recent
  from public.waitlist_leads
  where lower(email) = clean_email
    and created_at > now() - interval '1 hour';
  if recent >= 5 then
    return null;
  end if;

  insert into public.waitlist_leads (email, full_name, company)
  values (clean_email, clean_name, clean_company)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.submit_waitlist(text, text, text) from public;
grant execute on function public.submit_waitlist(text, text, text) to anon, authenticated;
