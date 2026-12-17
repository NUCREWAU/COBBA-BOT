-- Empty multi-tenant platform. No companies, candidates, or checklists are inserted.
-- Access roles live on profiles. The roles table is a job role a template can use.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('owner', 'admin', 'staff', 'candidate');
  end if;
end $$;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  role public.app_role not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 40),
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  site_id uuid not null references public.sites (id) on delete restrict,
  role_id uuid not null references public.roles (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.template_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  template_id uuid not null references public.templates (id) on delete cascade,
  section_label text not null check (char_length(section_label) between 1 and 80),
  section_order integer not null check (section_order >= 0 and section_order < 100),
  item_order integer not null check (item_order >= 0 and item_order < 200),
  title text not null check (char_length(title) between 1 and 160),
  actor text not null check (actor in ('bot', 'person')),
  requires_document boolean not null default false,
  kind text not null default 'task' check (kind in ('task', 'document', 'medical', 'background', 'contract', 'pack')),
  created_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text check (email is null or char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 40),
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  email text not null check (char_length(email) between 3 and 200),
  role public.app_role not null check (role in ('admin', 'staff', 'candidate')),
  candidate_id uuid references public.candidates (id) on delete set null,
  token_hash text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mobilisations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  template_id uuid references public.templates (id) on delete set null,
  client_name text not null default '',
  site_name text not null default '',
  role_name text not null default '',
  start_on date,
  created_at timestamptz not null default now()
);

create table if not exists public.mobilisation_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null references public.mobilisations (id) on delete cascade,
  template_item_id uuid references public.template_items (id) on delete set null,
  section_label text not null,
  section_order integer not null,
  item_order integer not null,
  title text not null,
  actor text not null check (actor in ('bot', 'person')),
  requires_document boolean not null default false,
  kind text not null default 'task',
  status text not null default 'queued' check (status in ('queued', 'done', 'needs_you')),
  note text check (note is null or char_length(note) <= 240),
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_item_id uuid not null references public.mobilisation_items (id) on delete cascade,
  storage_path text not null,
  file_name text not null check (char_length(file_name) <= 180),
  mime_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 10485760),
  check_status text not null default 'pending' check (check_status in ('pending', 'accepted', 'flagged')),
  created_at timestamptz not null default now()
);

create table if not exists public.partner_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_item_id uuid not null references public.mobilisation_items (id) on delete cascade,
  kind text not null check (kind in ('medical', 'background')),
  status text not null check (status in ('requested', 'result')),
  detail text check (detail is null or char_length(detail) <= 240),
  created_at timestamptz not null default now()
);

create table if not exists public.packs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  mobilisation_id uuid not null unique references public.mobilisations (id) on delete cascade,
  storage_path text,
  status text not null check (status in ('queued', 'ready', 'sent')),
  created_at timestamptz not null default now()
);

create table if not exists public.outbox (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  channel text not null check (channel in ('email', 'sms')),
  recipient text not null,
  subject text,
  body text not null check (char_length(body) <= 2000),
  status text not null default 'queued' check (status in ('queued', 'sent', 'skipped')),
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.tenants (id) on delete cascade,
  plan text check (plan is null or plan in ('bronze', 'silver', 'gold')),
  status text not null default 'none',
  stripe_customer_id text,
  stripe_subscription_id text,
  trial_ends_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  email text not null,
  created_at timestamptz not null default now()
);

create index if not exists profiles_tenant_idx on public.profiles (tenant_id);
create index if not exists clients_tenant_idx on public.clients (tenant_id);
create index if not exists sites_tenant_idx on public.sites (tenant_id, client_id);
create index if not exists roles_tenant_idx on public.roles (tenant_id);
create index if not exists templates_tenant_idx on public.templates (tenant_id);
create index if not exists template_items_template_idx on public.template_items (template_id, section_order, item_order);
create index if not exists candidates_tenant_idx on public.candidates (tenant_id);
create index if not exists candidates_user_idx on public.candidates (user_id);
create index if not exists mobilisations_tenant_idx on public.mobilisations (tenant_id, candidate_id);
create index if not exists mobilisation_items_parent_idx on public.mobilisation_items (mobilisation_id, section_order, item_order);
create index if not exists documents_item_idx on public.documents (mobilisation_item_id);
create index if not exists audit_tenant_idx on public.audit_log (tenant_id, created_at desc);
create index if not exists login_attempts_email_idx on public.login_attempts (email, created_at desc);
create index if not exists invites_hash_idx on public.invites (token_hash);

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = (select auth.uid())
$$;

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.hash_token(p_token text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select encode(digest(convert_to(coalesce(p_token, ''), 'utf8'), 'sha256'), 'hex')
$$;

create or replace function public.register_login_attempt(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recent int;
  clean text := lower(trim(coalesce(p_email, '')));
begin
  if clean = '' then
    raise exception 'rate limited';
  end if;
  select count(*) into recent
  from public.login_attempts
  where email = clean
    and created_at > now() - interval '15 minutes';
  if recent >= 8 then
    raise exception 'rate limited';
  end if;
  insert into public.login_attempts (email) values (clean);
end;
$$;

create or replace function public.write_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rec_id uuid;
  tid uuid;
  cols text[];
begin
  if tg_op = 'DELETE' then
    rec_id := old.id;
    tid := old.tenant_id;
  else
    rec_id := new.id;
    tid := new.tenant_id;
  end if;
  if tg_op = 'UPDATE' then
    select coalesce(array_agg(n.key), '{}')
      into cols
    from jsonb_each(to_jsonb(new)) as n(key, value)
    where to_jsonb(old)->n.key is distinct from n.value
      and n.key not in ('phone', 'email', 'full_name', 'note', 'body', 'recipient', 'detail', 'file_name');
  end if;
  insert into public.audit_log (tenant_id, actor_id, action, entity, entity_id, detail)
  values (
    tid,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    rec_id,
    case when cols is null then '{}'::jsonb else jsonb_build_object('columns', to_jsonb(cols)) end
  );
  return coalesce(new, old);
end;
$$;

create or replace function public.protect_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.tenant_id is distinct from old.tenant_id then
    new.tenant_id := old.tenant_id;
  end if;
  if new.id is distinct from old.id then
    new.id := old.id;
  end if;
  if (select public.current_app_role()) is distinct from 'owner'
     and (select public.current_app_role()) is distinct from 'admin' then
    new.role := old.role;
  end if;
  if new.role = 'owner' and old.role is distinct from 'owner'
     and (select public.current_app_role()) is distinct from 'owner' then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_token text := nullif(trim(coalesce(new.raw_user_meta_data->>'invite', '')), '');
  invite public.invites%rowtype;
  new_tenant uuid;
  company_name text := nullif(trim(coalesce(new.raw_user_meta_data->>'company', '')), '');
  person_name text := coalesce(nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''), '');
begin
  if raw_token is not null then
    select * into invite
    from public.invites
    where token_hash = public.hash_token(raw_token)
      and accepted_at is null
      and expires_at > now()
      and lower(email) = lower(coalesce(new.email, ''));
    if invite.id is null then
      raise exception 'invalid invite';
    end if;
    insert into public.profiles (id, tenant_id, role, full_name)
    values (new.id, invite.tenant_id, invite.role, person_name);
    update public.invites set accepted_at = now() where id = invite.id;
    if invite.candidate_id is not null then
      update public.candidates
      set user_id = new.id
      where id = invite.candidate_id
        and tenant_id = invite.tenant_id;
    end if;
    return new;
  end if;

  insert into public.tenants (name)
  values (coalesce(company_name, 'New company'))
  returning id into new_tenant;
  insert into public.profiles (id, tenant_id, role, full_name)
  values (new.id, new_tenant, 'owner', person_name);
  insert into public.subscriptions (tenant_id, status)
  values (new_tenant, 'none');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile();

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'clients', 'sites', 'roles', 'templates', 'template_items',
    'candidates', 'invites', 'mobilisations', 'mobilisation_items', 'documents',
    'partner_requests', 'packs', 'outbox', 'subscriptions'
  ]
  loop
    execute format('drop trigger if exists audit_%I on public.%I', tbl, tbl);
    execute format(
      'create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.write_audit()',
      tbl, tbl
    );
  end loop;
end $$;

create or replace function public.record_view(p_entity text, p_entity_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid := public.current_tenant_id();
begin
  if tid is null or (select auth.uid()) is null then
    raise exception 'not allowed';
  end if;
  if p_entity not in ('documents', 'packs') then
    raise exception 'not allowed';
  end if;
  insert into public.audit_log (tenant_id, actor_id, action, entity, entity_id, detail)
  values (tid, auth.uid(), 'view', p_entity, p_entity_id, '{}'::jsonb);
end;
$$;

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.sites enable row level security;
alter table public.roles enable row level security;
alter table public.templates enable row level security;
alter table public.template_items enable row level security;
alter table public.candidates enable row level security;
alter table public.invites enable row level security;
alter table public.mobilisations enable row level security;
alter table public.mobilisation_items enable row level security;
alter table public.documents enable row level security;
alter table public.partner_requests enable row level security;
alter table public.packs enable row level security;
alter table public.outbox enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_log enable row level security;
alter table public.login_attempts enable row level security;

alter table public.tenants force row level security;
alter table public.profiles force row level security;
alter table public.clients force row level security;
alter table public.sites force row level security;
alter table public.roles force row level security;
alter table public.templates force row level security;
alter table public.template_items force row level security;
alter table public.candidates force row level security;
alter table public.invites force row level security;
alter table public.mobilisations force row level security;
alter table public.mobilisation_items force row level security;
alter table public.documents force row level security;
alter table public.partner_requests force row level security;
alter table public.packs force row level security;
alter table public.outbox force row level security;
alter table public.subscriptions force row level security;
alter table public.audit_log force row level security;
alter table public.login_attempts force row level security;

grant usage on schema public to anon, authenticated, service_role;

grant select, update on public.tenants to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.sites to authenticated;
grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, update, delete on public.templates to authenticated;
grant select, insert, update, delete on public.template_items to authenticated;
grant select, insert, update, delete on public.candidates to authenticated;
grant select, insert, update, delete on public.invites to authenticated;
grant select, insert, update, delete on public.mobilisations to authenticated;
grant select, insert, update, delete on public.mobilisation_items to authenticated;
grant select, insert, delete on public.documents to authenticated;
grant select, insert, update on public.partner_requests to authenticated;
grant select, insert, update on public.packs to authenticated;
grant select, insert, update on public.outbox to authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.audit_log to authenticated;

revoke all on public.login_attempts from anon, authenticated;

create policy tenants_select on public.tenants
  for select to authenticated
  using (id = (select public.current_tenant_id()));

create policy tenants_update on public.tenants
  for update to authenticated
  using (id = (select public.current_tenant_id()) and (select public.current_app_role()) = 'owner')
  with check (id = (select public.current_tenant_id()));

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (
      tenant_id = (select public.current_tenant_id())
      and (select public.current_app_role()) in ('owner', 'admin', 'staff')
    )
  );

create policy profiles_update on public.profiles
  for update to authenticated
  using (
    id = (select auth.uid())
    or (
      tenant_id = (select public.current_tenant_id())
      and (select public.current_app_role()) in ('owner', 'admin')
    )
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy clients_select on public.clients
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy clients_insert on public.clients
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy clients_update on public.clients
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy clients_delete on public.clients
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy sites_select on public.sites
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy sites_insert on public.sites
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy sites_update on public.sites
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy sites_delete on public.sites
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy roles_select on public.roles
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy roles_insert on public.roles
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy roles_update on public.roles
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy roles_delete on public.roles
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy templates_select on public.templates
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy templates_insert on public.templates
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy templates_update on public.templates
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy templates_delete on public.templates
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy template_items_select on public.template_items
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy template_items_insert on public.template_items
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy template_items_update on public.template_items
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy template_items_delete on public.template_items
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy candidates_select on public.candidates
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (
      (select public.current_app_role()) in ('owner', 'admin', 'staff')
      or user_id = (select auth.uid())
    )
  );

create policy candidates_write on public.candidates
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy candidates_update on public.candidates
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy candidates_delete on public.candidates
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy invites_all on public.invites
  for all to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy mobilisations_select on public.mobilisations
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (
      (select public.current_app_role()) in ('owner', 'admin', 'staff')
      or exists (
        select 1 from public.candidates c
        where c.id = mobilisations.candidate_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy mobilisations_write on public.mobilisations
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy mobilisations_update on public.mobilisations
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy mobilisation_items_select on public.mobilisation_items
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (
      (select public.current_app_role()) in ('owner', 'admin', 'staff')
      or exists (
        select 1
        from public.mobilisations m
        join public.candidates c on c.id = m.candidate_id
        where m.id = mobilisation_items.mobilisation_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy mobilisation_items_write on public.mobilisation_items
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy mobilisation_items_update on public.mobilisation_items
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy documents_select on public.documents
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (
      (select public.current_app_role()) in ('owner', 'admin', 'staff')
      or exists (
        select 1
        from public.mobilisation_items mi
        join public.mobilisations m on m.id = mi.mobilisation_id
        join public.candidates c on c.id = m.candidate_id
        where mi.id = documents.mobilisation_item_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy documents_insert on public.documents
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (
      (select public.current_app_role()) in ('owner', 'admin', 'staff')
      or exists (
        select 1
        from public.mobilisation_items mi
        join public.mobilisations m on m.id = mi.mobilisation_id
        join public.candidates c on c.id = m.candidate_id
        where mi.id = mobilisation_item_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create policy documents_delete on public.documents
  for delete to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy partner_requests_select on public.partner_requests
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy partner_requests_write on public.partner_requests
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy partner_requests_update on public.partner_requests
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy packs_select on public.packs
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy packs_write on public.packs
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy packs_update on public.packs
  for update to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (tenant_id = (select public.current_tenant_id()));

create policy outbox_select on public.outbox
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy outbox_insert on public.outbox
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create policy subscriptions_select on public.subscriptions
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin')
  );

create policy audit_select on public.audit_log
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

revoke all on function public.current_tenant_id() from public;
revoke all on function public.current_app_role() from public;
revoke all on function public.hash_token(text) from public;
revoke all on function public.register_login_attempt(text) from public;
revoke all on function public.record_view(text, uuid) from public;
grant execute on function public.current_tenant_id() to authenticated;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.hash_token(text) to authenticated;
grant execute on function public.register_login_attempt(text) to anon, authenticated;
grant execute on function public.record_view(text, uuid) to authenticated;

-- The private documents bucket is created by the server when a service role
-- key is present. The hosted migration role cannot own storage.objects, so
-- storage policies are not created here. The app never hands the browser a
-- direct upload; every file read or write goes through a server route that
-- checks the company first.
