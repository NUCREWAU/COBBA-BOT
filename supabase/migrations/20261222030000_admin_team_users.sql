-- Pre-provisioned NUCREW / COBBA BOT admins.
-- This file is not applied to the live database from the app.
-- It does not send invite email. Accounts stay Ready for launch until launch day.

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null unique,
  full_name text not null,
  position_title text not null,
  role text not null check (role in ('super_admin', 'mobilisation_admin', 'recruitment_admin', 'support_admin')),
  active boolean not null default false,
  status text not null default 'ready_for_launch' check (status in ('ready_for_launch', 'active', 'invited', 'disabled')),
  created_at timestamptz not null default now(),
  last_active_at timestamptz
);

insert into public.admin_users (email, full_name, position_title, role, active, status)
values
  ('matt@nucrew.com.au', 'Matt Spurling', 'Director', 'super_admin', false, 'ready_for_launch'),
  ('tim@nucrew.com.au', 'Tim Radcliffe', 'Director', 'super_admin', false, 'ready_for_launch'),
  ('katie@nucrew.com.au', 'Katie Truphet', 'Manager', 'super_admin', false, 'ready_for_launch'),
  ('jane@nucrew.com.au', 'Jane Ligeralde', 'Mobilisation Manager', 'mobilisation_admin', false, 'ready_for_launch'),
  ('dustine@nucrew.com.au', 'Dustine Roxas', 'Mobilisation Consultant', 'mobilisation_admin', false, 'ready_for_launch'),
  ('faye@nucrew.com.au', 'Faye Jiongco', 'Mobilisation Consultant', 'mobilisation_admin', false, 'ready_for_launch'),
  ('justin@nucrew.com.au', 'Justin Garcia', 'Recruitment Consultant', 'recruitment_admin', false, 'ready_for_launch'),
  ('kimberly@nucrew.com.au', 'Kimberly Tolentino', 'Recruitment Consultant', 'recruitment_admin', false, 'ready_for_launch'),
  ('thomas@nucrew.com.au', 'Thomas Cathcart', 'Recruitment Consultant', 'recruitment_admin', false, 'ready_for_launch'),
  ('gemma@nucrew.com.au', 'Gemma Andrews', 'Recruitment Consultant', 'recruitment_admin', false, 'ready_for_launch')
on conflict (email) do update set
  full_name = excluded.full_name,
  position_title = excluded.position_title,
  role = excluded.role,
  active = public.admin_users.active,
  status = case
    when public.admin_users.status = 'active' then public.admin_users.status
    else excluded.status
  end;

create or replace function public.is_cobba_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where active = true
      and status = 'active'
      and (
        user_id = auth.uid()
        or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

alter table public.admin_users enable row level security;

drop policy if exists "cobba admins read admin users" on public.admin_users;
create policy "cobba admins read admin users"
  on public.admin_users
  for select
  using (public.is_cobba_admin());

drop policy if exists "cobba admins manage admin users" on public.admin_users;
create policy "cobba admins manage admin users"
  on public.admin_users
  for all
  using (public.is_cobba_admin())
  with check (public.is_cobba_admin());
