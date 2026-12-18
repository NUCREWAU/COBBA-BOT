-- Assistant chat, drafts, and template item flags.
-- Idempotent. No customer rows are inserted.

alter table public.template_items
  add column if not exists check_expiry boolean not null default false,
  add column if not exists include_in_pack boolean not null default true,
  add column if not exists allow_na boolean not null default true;

create table if not exists public.assistant_threads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  thread_id uuid not null references public.assistant_threads (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  body text not null check (char_length(body) between 1 and 4000),
  cards jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.assistant_drafts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('sms', 'email', 'pack', 'bulk')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'sent', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists assistant_messages_thread_idx on public.assistant_messages (thread_id, created_at);
create index if not exists assistant_drafts_user_idx on public.assistant_drafts (tenant_id, user_id, created_at desc);

alter table public.assistant_threads enable row level security;
alter table public.assistant_threads force row level security;
alter table public.assistant_messages enable row level security;
alter table public.assistant_messages force row level security;
alter table public.assistant_drafts enable row level security;
alter table public.assistant_drafts force row level security;

revoke all on public.assistant_threads from anon;
revoke all on public.assistant_messages from anon;
revoke all on public.assistant_drafts from anon;
grant select, insert, update on public.assistant_threads to authenticated;
grant select, insert on public.assistant_messages to authenticated;
grant select, insert, update on public.assistant_drafts to authenticated;

drop policy if exists assistant_threads_own on public.assistant_threads;
create policy assistant_threads_own on public.assistant_threads
  for all to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

drop policy if exists assistant_messages_own on public.assistant_messages;
create policy assistant_messages_own on public.assistant_messages
  for select to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

drop policy if exists assistant_messages_insert on public.assistant_messages;
create policy assistant_messages_insert on public.assistant_messages
  for insert to authenticated
  with check (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create or replace function public.assistant_message_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.assistant_threads
    where id = new.thread_id
      and tenant_id = new.tenant_id
      and user_id = new.user_id
  ) then
    raise exception 'not allowed';
  end if;
  return new;
end;
$$;

drop trigger if exists assistant_message_owner on public.assistant_messages;
create trigger assistant_message_owner
  before insert on public.assistant_messages
  for each row execute function public.assistant_message_owner();

drop policy if exists assistant_drafts_own on public.assistant_drafts;
create policy assistant_drafts_own on public.assistant_drafts
  for all to authenticated
  using (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  )
  with check (
    tenant_id = (select public.current_tenant_id())
    and user_id = (select auth.uid())
    and (select public.current_app_role()) in ('owner', 'admin', 'staff')
  );

create or replace function public.log_assistant_action(p_action text, p_entity text, p_entity_id uuid, p_detail jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select public.current_app_role()) not in ('owner', 'admin', 'staff') then
    raise exception 'not allowed';
  end if;
  insert into public.audit_log (tenant_id, actor_id, action, entity, entity_id, detail)
  values (
    public.current_tenant_id(),
    auth.uid(),
    left(coalesce(p_action, 'assistant'), 80),
    left(coalesce(p_entity, 'assistant'), 80),
    p_entity_id,
    coalesce(p_detail, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.log_assistant_action(text, text, uuid, jsonb) from public;
grant execute on function public.log_assistant_action(text, text, uuid, jsonb) to authenticated;
