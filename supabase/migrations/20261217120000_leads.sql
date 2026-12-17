-- Public trial and demo enquiries. Inserts go through submit_lead only.
-- No read policy: the anon key cannot list these rows.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('trial', 'demo')),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  company text not null check (char_length(company) between 1 and 160),
  phone text check (phone is null or char_length(phone) <= 40),
  mobes integer check (mobes is null or (mobes >= 0 and mobes <= 10000)),
  plan text check (plan is null or plan in ('bronze', 'silver', 'gold')),
  note text check (note is null or char_length(note) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;

create index if not exists leads_email_created_idx
  on public.leads (lower(email), created_at desc);

create or replace function public.submit_lead(
  p_kind text,
  p_full_name text,
  p_email text,
  p_company text,
  p_phone text,
  p_mobes integer,
  p_plan text,
  p_note text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  clean_email text := lower(trim(coalesce(p_email, '')));
  recent int;
begin
  if p_kind not in ('trial', 'demo') then
    raise exception 'invalid lead';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) not between 1 and 120 then
    raise exception 'invalid lead';
  end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(clean_email) > 200 then
    raise exception 'invalid lead';
  end if;
  if char_length(trim(coalesce(p_company, ''))) not between 1 and 160 then
    raise exception 'invalid lead';
  end if;
  if p_phone is not null and char_length(p_phone) > 40 then
    raise exception 'invalid lead';
  end if;
  if p_mobes is not null and (p_mobes < 0 or p_mobes > 10000) then
    raise exception 'invalid lead';
  end if;
  if p_plan is not null and p_plan not in ('bronze', 'silver', 'gold') then
    raise exception 'invalid lead';
  end if;
  if p_kind = 'trial' and p_plan is null then
    raise exception 'invalid lead';
  end if;
  if p_note is not null and char_length(p_note) > 2000 then
    raise exception 'invalid lead';
  end if;

  select count(*) into recent
  from public.leads
  where lower(email) = clean_email
    and created_at > now() - interval '1 hour';
  if recent >= 5 then
    raise exception 'rate limited';
  end if;

  insert into public.leads (kind, full_name, email, company, phone, mobes, plan, note)
  values (
    p_kind,
    trim(p_full_name),
    trim(p_email),
    trim(p_company),
    nullif(trim(coalesce(p_phone, '')), ''),
    p_mobes,
    p_plan,
    nullif(trim(coalesce(p_note, '')), '')
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.submit_lead(text, text, text, text, text, integer, text, text) from public;
grant execute on function public.submit_lead(text, text, text, text, text, integer, text, text) to anon, authenticated;
