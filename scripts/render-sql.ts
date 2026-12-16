import { mkdirSync, writeFileSync } from "node:fs";
import { CHECKLIST_ITEMS } from "../src/lib/checklist/catalog";
import {
  PACK_DESTINATION_EMAIL,
  TENANT_ID,
  buildWorkspace,
  type SampleCandidate,
  type SampleForm,
  type SampleReference,
} from "../src/lib/sample/workspace";

const columnSql = CHECKLIST_ITEMS.map((item) => `  ${item.key} check_mark`).join(",\n");

const itemInserts = CHECKLIST_ITEMS.map((item) => {
  const label = sqlText(item.label);
  const mc = item.mcLabel ? sqlText(item.mcLabel) : "null";
  return `  ('${item.key}', ${label}, ${item.section}, ${item.sort}, '${item.rule}', ${item.qube ? "true" : "false"}, ${mc})`;
}).join(",\n");

const migration = `-- COBBA BOT foundation schema.
-- Checklist rules mirror the Softr mobilisation formulas.
-- Real candidate exports do not belong in this repository.

-- Supabase already has these roles. Create them only on a plain Postgres.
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

-- Supabase provides pgcrypto. Plain Postgres 13+ already has gen_random_uuid().
do $$
begin
  create extension if not exists pgcrypto;
exception
  when others then
    null;
end $$;

create domain check_mark as text
  constraint check_mark_values check (value in ('YES', 'NO', 'N/A'));

create table tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  pack_destination_email text,
  created_at timestamptz not null default now(),
  constraint pack_destination_email_lowercase check (
    pack_destination_email is null
    or pack_destination_email = lower(pack_destination_email)
  )
);

comment on column tenants.pack_destination_email is
  'Lowercase inbox that receives a Mobe Pack. Operational tenant data, never shown on public pages.';

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  tenant_id uuid not null references tenants (id) on delete cascade,
  role text not null check (role in ('staff', 'admin')),
  full_name text,
  created_at timestamptz not null default now()
);

create table candidates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  full_name text not null,
  mobe_status text not null default 'Active' check (mobe_status in ('Active', 'ON HOLD')),
  consultant text,
  client text not null,
  client_dashboard text not null,
  position text not null default '',
  site text,
  roster text,
  start_date date,
  pay_rate numeric(8, 2),
  charge_rate numeric(8, 2),
  allowances text,
  ppe_size text,
  email text,
  mobile text,
  address text,
  emergency_contact text,
  date_of_birth date,
  last_call_on date,
  last_call_by text,
  last_call_note text,
  dot_checked_on date,
  fitness_to_drive_expiry date,
  pack_sent_at timestamptz,
  jobadder_id text,
  headshot_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
${columnSql},
  name_match_key text generated always as (
    case
      when btrim(coalesce(full_name, '')) = '' then ''
      else lower(
        split_part(btrim(full_name), ' ', 1) || ' ' ||
        regexp_replace(btrim(full_name), '^.* ', '')
      )
    end
  ) stored
);

comment on column candidates.pack_sent_at is
  'Set when a Mobe Pack email has been handed off. The queue trigger will not fire again while this is set.';

comment on column candidates.dot_checked_on is
  'DOT Check counts as YES only when this date is within the last 30 days.';

create table checklist_items (
  key text primary key,
  label text not null,
  section smallint not null check (section between 1 and 7),
  sort_order smallint not null,
  rule text not null check (rule in (
    'core', 'mc_only', 'hampton_skip', 'saltbush', 'site_optional',
    'mc_optional', 'hampton_or_set', 'display_only'
  )),
  counts_for_qube boolean not null default false,
  mc_label text
);

insert into checklist_items (key, label, section, sort_order, rule, counts_for_qube, mc_label) values
${itemInserts};

create table reference_checks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  candidate_id uuid references candidates (id) on delete set null,
  referee_full_name text,
  submitted_at timestamptz,
  referee_position text,
  company text,
  contact_number text,
  email text,
  relationship_to_candidate text,
  dates_employed text,
  job_responsibilities text,
  technical_skills text,
  problem_solving_skills text,
  teamwork text,
  behaviour text,
  health_safety text,
  physical_capacity text,
  would_rehire text,
  rehire_comments text,
  rating_reliability text,
  rating_fitness text,
  rating_site_procedures text,
  rating_attitude text,
  rating_quality text,
  additional_comments text,
  left_on_good_terms text,
  reason_if_no text,
  declaration_confirmed boolean,
  sync_status text,
  archive_reason text,
  tally_url text,
  created_at timestamptz not null default now(),
  referee_match_phone text generated always as (
    case
      when btrim(coalesce(contact_number, '')) = '' then 'no-phone-' || id::text
      else btrim(contact_number)
    end
  ) stored,
  referee_match_email text generated always as (
    case
      when btrim(coalesce(email, '')) = '' then 'no-email-' || id::text
      else lower(btrim(email))
    end
  ) stored
);

create table mc_driver_checklists (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  candidate_id uuid references candidates (id) on delete set null,
  full_name text,
  submitted_at timestamptz,
  mobile_number text,
  email text,
  wa_white_card_held text,
  wa_white_card text,
  australian_mc_licence text,
  mobile_plant text,
  wa_fatigue text,
  commercial_medical text,
  working_rights text,
  passport_birth_certificate text,
  visa_type text,
  visa_expiry date,
  work_restrictions text,
  vevo_visa_check text,
  vevo_consent text,
  npc_status text,
  npc_document text,
  headshot text,
  shirt_size text,
  jacket_size text,
  pants_size text,
  boot_size text,
  referee_1_name text,
  referee_1_company text,
  referee_1_mobile text,
  referee_1_email text,
  referee_2_name text,
  referee_2_company text,
  referee_2_mobile text,
  referee_2_email text,
  additional_documents text,
  declaration_confirmed boolean,
  sync_status text,
  archive_reason text,
  tally_url text,
  created_at timestamptz not null default now(),
  name_match_key text generated always as (
    case
      when btrim(coalesce(full_name, '')) = '' then 'no-name-' || id::text
      else lower(
        split_part(btrim(full_name), ' ', 1) || ' ' ||
        regexp_replace(btrim(full_name), '^.* ', '')
      )
    end
  ) stored
);

create table all_role_checklists (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  candidate_id uuid references candidates (id) on delete set null,
  full_name text,
  submitted_at timestamptz,
  mobile_number text,
  email text,
  wa_white_card_held text,
  wa_white_card text,
  australian_drivers_licence text,
  mobile_plant text,
  trade_certificates text,
  forklift_ticket text,
  working_at_heights text,
  confined_spaces text,
  gas_test_atmospheres text,
  previous_medical text,
  working_rights text,
  passport_birth_certificate text,
  visa_type text,
  visa_expiry date,
  work_restrictions text,
  vevo_visa_check text,
  vevo_consent text,
  npc_status text,
  npc_document text,
  headshot text,
  shirt_size text,
  jacket_size text,
  pants_size text,
  boot_size text,
  referee_1_name text,
  referee_1_company text,
  referee_1_mobile text,
  referee_1_email text,
  referee_2_name text,
  referee_2_company text,
  referee_2_mobile text,
  referee_2_email text,
  additional_documents text,
  declaration_confirmed boolean,
  sync_status text,
  archive_reason text,
  tally_url text,
  created_at timestamptz not null default now(),
  name_match_key text generated always as (
    case
      when btrim(coalesce(full_name, '')) = '' then 'no-name-' || id::text
      else lower(
        split_part(btrim(full_name), ' ', 1) || ' ' ||
        regexp_replace(btrim(full_name), '^.* ', '')
      )
    end
  ) stored
);

create table pack_send_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  candidate_id uuid not null references candidates (id) on delete cascade,
  status text not null check (status in ('queued', 'sent', 'failed', 'skipped')),
  destination_email text,
  detail text,
  created_at timestamptz not null default now()
);

comment on table pack_send_log is
  'Queue of Mobe Pack sends. The database never sends email. A worker should POST /api/mobe-pack/[id] for status = queued.';

create index candidates_tenant_idx on candidates (tenant_id, mobe_status);
create index candidates_client_idx on candidates (tenant_id, client);
create index candidates_consultant_idx on candidates (tenant_id, consultant);
create index reference_checks_candidate_idx on reference_checks (candidate_id);
create index mc_driver_candidate_idx on mc_driver_checklists (candidate_id);
create index all_role_candidate_idx on all_role_checklists (candidate_id);
create index pack_send_log_candidate_idx on pack_send_log (candidate_id, status);

create or replace function public.perth_today()
returns date
language sql
stable
as $$
  select (timezone('Australia/Perth', now()))::date
$$;

create or replace function public.last_call_flag(last_call_on date)
returns text
language sql
stable
as $$
  select case
    when last_call_on is null then 'NO CALL FOUND'
    when last_call_on >= public.perth_today() then 'CALLED TODAY'
    when last_call_on = public.perth_today() - 1 then 'OK'
    else 'NO CALL ' || (public.perth_today() - last_call_on)::text || 'd'
  end
$$;

create or replace function public.score_candidate(c public.candidates)
returns jsonb
language plpgsql
stable
as $$
declare
  payload jsonb := to_jsonb(c);
  as_of date := public.perth_today();
  client_name text := lower(coalesce(c.client, ''));
  position_name text := lower(coalesce(c.position, ''));
  is_qube boolean := position('qube' in client_name) > 0 or c.client_dashboard = 'QUBE Bulk';
  is_hampton boolean := position('hampton' in client_name) > 0;
  is_saltbush boolean := position('saltbush' in client_name) > 0;
  is_mc boolean := position_name ~ '(^|[^a-z0-9_])mc([^a-z0-9_]|$)|road train|side tipper|water ?cart';
  red_count int := 0;
  yellow_count int := 0;
  ready_target int := 0;
  checklist text := '';
  red_list text := '';
  item record;
  stored text;
  status text;
  in_target boolean;
  label text;
  dot_on date;
begin
  for item in
    select * from public.checklist_items order by section, sort_order, key
  loop
    stored := nullif(payload ->> item.key, '');
    status := stored;

    if item.key = 'dot_check' and status = 'YES' then
      dot_on := nullif(payload ->> 'dot_checked_on', '')::date;
      if dot_on is null or dot_on > as_of or dot_on < as_of - 30 then
        status := 'NO';
      end if;
    end if;

    if item.rule = 'saltbush' and is_saltbush and status is null then
      status := 'NO';
    end if;

    if item.rule = 'hampton_or_set' and is_hampton and status is null then
      status := 'NO';
    end if;

    in_target := case
      when is_qube then item.counts_for_qube
      when item.rule = 'display_only' then false
      when item.rule = 'core' then true
      when item.rule = 'mc_only' then is_mc
      when item.rule = 'hampton_skip' then not is_hampton
      when item.rule in ('saltbush', 'site_optional') then status is not null
      when item.rule = 'mc_optional' then is_mc and status is not null
      when item.rule = 'hampton_or_set' then is_hampton or status is not null
      else false
    end;

    label := case
      when is_mc and item.mc_label is not null then item.mc_label
      else item.label
    end;

    if in_target then
      ready_target := ready_target + 1;
      if status = 'NO' then
        red_count := red_count + 1;
        red_list := case when red_list = '' then label else red_list || ', ' || label end;
      elsif status in ('YES', 'N/A') then
        yellow_count := yellow_count + 1;
      end if;
    end if;

    if in_target
      or (is_qube and stored is not null)
      or (item.rule = 'display_only' and stored is not null)
    then
      checklist := checklist || label || ': ' || coalesce(status, 'BLANK') || E'\\n';
    end if;
  end loop;

  checklist := rtrim(checklist, E'\\n');

  return jsonb_build_object(
    'red_count', red_count,
    'yellow_count', yellow_count,
    'ready_target', ready_target,
    'pct_complete', case
      when ready_target = 0 then 0
      else greatest(0, (ready_target - red_count)::numeric / ready_target)
    end,
    'ready', ready_target > 0 and red_count = 0 and yellow_count = ready_target,
    'ready_label', case
      when ready_target > 0 and red_count = 0 and yellow_count = ready_target then 'READY'
      else 'NOT READY'
    end,
    'mobe_checklist', checklist,
    'red_list', red_list,
    'is_qube', is_qube,
    'is_mc', is_mc
  );
end;
$$;

create view public.candidate_mobilisation
with (security_invoker = true) as
select
  c.*,
  (s.score ->> 'red_count')::int as red_count,
  (s.score ->> 'yellow_count')::int as yellow_count,
  (s.score ->> 'ready_target')::int as ready_target,
  (s.score ->> 'pct_complete')::numeric as pct_complete,
  (s.score ->> 'ready')::boolean as ready,
  s.score ->> 'ready_label' as ready_label,
  s.score ->> 'mobe_checklist' as mobe_checklist,
  s.score ->> 'red_list' as red_list,
  public.last_call_flag(c.last_call_on) as last_call_flag,
  (s.score ->> 'is_qube')::boolean as is_qube,
  (position('mlg' in lower(c.client)) > 0) as is_mlg
from public.candidates c
cross join lateral (select public.score_candidate(c) as score) s;

comment on view public.candidate_mobilisation is
  'Derived mobilisation fields: red_count, ready, pct_complete, and the generated mobe_checklist.';

create or replace function public.queue_mobe_pack()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  old_red int := (public.score_candidate(old) ->> 'red_count')::int;
  new_red int := (public.score_candidate(new) ->> 'red_count')::int;
  destination text;
begin
  -- Fires once, when red_count falls from above 0 to 0, and only if a pack
  -- has not already been sent. This does not send email.
  -- TODO: a worker should POST /api/mobe-pack/{id} for each queued row.
  -- That route builds the PDF, emails tenants.pack_destination_email, then
  -- sets mobilisation_pack_sent = 'YES' and pack_sent_at.
  if old_red > 0
    and new_red = 0
    and new.pack_sent_at is null
    and not exists (
      select 1 from public.pack_send_log
      where candidate_id = new.id
        and status in ('queued', 'sent')
    )
  then
    select pack_destination_email into destination
    from public.tenants
    where id = new.tenant_id;

    insert into public.pack_send_log (tenant_id, candidate_id, status, destination_email, detail)
    values (
      new.tenant_id,
      new.id,
      'queued',
      destination,
      'TODO: POST /api/mobe-pack/' || new.id::text
        || ' once. Build the pack PDF from the client checklist and stored documents, email pack_destination_email, then set mobilisation_pack_sent = YES and pack_sent_at. Do not send email from the database.'
    );
  end if;
  return new;
end;
$$;

create trigger candidates_queue_mobe_pack
after update on public.candidates
for each row
execute function public.queue_mobe_pack();

create or replace function public.touch_candidate()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger candidates_touch
before update on public.candidates
for each row
execute function public.touch_candidate();

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  tid uuid;
begin
  select id into tid from public.tenants where slug = 'nucrew' limit 1;
  if tid is null then
    return new;
  end if;
  insert into public.profiles (id, tenant_id, role, full_name)
  values (
    new.id,
    tid,
    'staff',
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

do $$
begin
  if exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth' and c.relname = 'users'
  ) then
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    execute 'create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()';
  end if;
end $$;

alter table tenants enable row level security;
alter table profiles enable row level security;
alter table candidates enable row level security;
alter table checklist_items enable row level security;
alter table reference_checks enable row level security;
alter table mc_driver_checklists enable row level security;
alter table all_role_checklists enable row level security;
alter table pack_send_log enable row level security;

create policy tenants_select on tenants
for select to authenticated
using (id = public.current_tenant_id());

create policy tenants_update_admin on tenants
for update to authenticated
using (id = public.current_tenant_id() and public.current_profile_role() = 'admin')
with check (id = public.current_tenant_id() and public.current_profile_role() = 'admin');

create policy profiles_select on profiles
for select to authenticated
using (tenant_id = public.current_tenant_id());

create policy profiles_update_self on profiles
for update to authenticated
using (id = auth.uid())
with check (
  id = auth.uid()
  and tenant_id = public.current_tenant_id()
  and role = public.current_profile_role()
);

create policy checklist_read on checklist_items
for select to authenticated
using (true);

create policy candidates_all on candidates
for all to authenticated
using (tenant_id = public.current_tenant_id())
with check (tenant_id = public.current_tenant_id());

create policy reference_checks_all on reference_checks
for all to authenticated
using (tenant_id = public.current_tenant_id())
with check (tenant_id = public.current_tenant_id());

create policy mc_driver_all on mc_driver_checklists
for all to authenticated
using (tenant_id = public.current_tenant_id())
with check (tenant_id = public.current_tenant_id());

create policy all_role_all on all_role_checklists
for all to authenticated
using (tenant_id = public.current_tenant_id())
with check (tenant_id = public.current_tenant_id());

create policy pack_send_log_select on pack_send_log
for select to authenticated
using (tenant_id = public.current_tenant_id());

grant usage on schema public to authenticated;

grant select on tenants to authenticated;
grant update (name, pack_destination_email) on tenants to authenticated;
grant select, update on profiles to authenticated;
grant select on checklist_items to authenticated;
grant select, insert, update, delete on candidates to authenticated;
grant select, insert, update, delete on reference_checks to authenticated;
grant select, insert, update, delete on mc_driver_checklists to authenticated;
grant select, insert, update, delete on all_role_checklists to authenticated;
grant select on pack_send_log to authenticated;
grant select on candidate_mobilisation to authenticated;

grant execute on function public.score_candidate(public.candidates) to authenticated;
grant execute on function public.last_call_flag(date) to authenticated;
grant execute on function public.perth_today() to authenticated;
grant execute on function public.current_tenant_id() to authenticated;
grant execute on function public.current_profile_role() to authenticated;

revoke all on function public.queue_mobe_pack() from public;
revoke all on function public.handle_new_user() from public;

-- Private document bucket. Policies apply only when Supabase Storage is present.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('candidate-documents', 'candidate-documents', false)
    on conflict (id) do nothing;

    execute $policy$
      create policy candidate_documents_tenant on storage.objects
      for all to authenticated
      using (
        bucket_id = 'candidate-documents'
        and (storage.foldername(name))[1] = public.current_tenant_id()::text
      )
      with check (
        bucket_id = 'candidate-documents'
        and (storage.foldername(name))[1] = public.current_tenant_id()::text
      )
    $policy$;
  end if;
end $$;
`;

function sqlText(value: string) {
  return `'${value.replaceAll("'", "''")}'`;
}

function sql(value: string | number | boolean | null | undefined) {
  if (value == null || value === undefined) return "null";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return sqlText(value);
}

function insertCandidate(row: SampleCandidate) {
  const columns = [
    "id",
    "tenant_id",
    "full_name",
    "mobe_status",
    "consultant",
    "client",
    "client_dashboard",
    "position",
    "site",
    "roster",
    "start_date",
    "pay_rate",
    "charge_rate",
    "allowances",
    "ppe_size",
    "email",
    "mobile",
    "address",
    "emergency_contact",
    "date_of_birth",
    "last_call_on",
    "last_call_by",
    "last_call_note",
    "dot_checked_on",
    "fitness_to_drive_expiry",
    "pack_sent_at",
    "jobadder_id",
    ...CHECKLIST_ITEMS.map((item) => item.key),
  ];
  const values = [
    row.id,
    TENANT_ID,
    row.fullName,
    row.mobeStatus,
    row.consultant,
    row.client,
    row.clientDashboard,
    row.position,
    row.site,
    row.roster,
    row.startDate,
    row.payRate,
    row.chargeRate,
    row.allowances,
    row.ppeSize,
    row.email,
    row.mobile,
    row.address,
    row.emergencyContact,
    row.dateOfBirth,
    row.lastCallOn,
    row.lastCallBy,
    row.lastCallNote,
    row.dotCheckedOn,
    row.fitnessExpiry,
    row.packSentAt,
    row.jobadderId,
    ...CHECKLIST_ITEMS.map((item) => row.checks[item.key] ?? null),
  ];
  return `insert into candidates (${columns.join(", ")}) values (${values.map(sql).join(", ")});`;
}

function insertReference(row: SampleReference) {
  return `insert into reference_checks (
    id, tenant_id, candidate_id, referee_full_name, submitted_at, referee_position,
    company, contact_number, email, relationship_to_candidate, dates_employed,
    would_rehire, rating_reliability, rating_fitness, rating_quality, left_on_good_terms,
    declaration_confirmed, sync_status, archive_reason, tally_url
  ) values (
    ${sql(row.id)}, ${sql(TENANT_ID)}, ${sql(row.candidateId)}, ${sql(row.refereeFullName)},
    ${sql(row.submittedAt)}, ${sql(row.refereePosition)}, ${sql(row.company)},
    ${sql(row.contactNumber)}, ${sql(row.email)}, ${sql(row.relationship)},
    ${sql(row.datesEmployed)}, ${sql(row.wouldRehire)}, ${sql(row.ratingReliability)},
    ${sql(row.ratingFitness)}, ${sql(row.ratingQuality)}, ${sql(row.leftOnGoodTerms)},
    ${sql(row.declarationConfirmed)}, ${sql(row.syncStatus)}, ${sql(row.archiveReason)},
    ${sql(row.tallyUrl)}
  );`;
}

function insertForm(table: "mc_driver_checklists" | "all_role_checklists", row: SampleForm, mc: boolean) {
  const licenceColumn = mc ? "australian_mc_licence" : "australian_drivers_licence";
  const extraColumn = mc ? "wa_fatigue, commercial_medical" : "previous_medical";
  const extraValue = mc ? `${sql(row.fatigue)}, ${sql(row.medical)}` : sql(row.medical);
  return `insert into ${table} (
    id, tenant_id, candidate_id, full_name, submitted_at, mobile_number, email,
    wa_white_card_held, ${licenceColumn}, ${extraColumn},
    working_rights, npc_status, shirt_size, referee_1_name, referee_1_company,
    referee_1_mobile, referee_1_email, referee_2_name, referee_2_company,
    referee_2_mobile, referee_2_email, declaration_confirmed, sync_status, tally_url
  ) values (
    ${sql(row.id)}, ${sql(TENANT_ID)}, ${sql(row.candidateId)}, ${sql(row.fullName)},
    ${sql(row.submittedAt)}, ${sql(row.mobile)}, ${sql(row.email)}, ${sql(row.whiteCardHeld)},
    ${sql(row.driversLicence)}, ${extraValue}, ${sql(row.workingRights)},
    ${sql(row.npcStatus)}, ${sql(row.shirtSize)}, ${sql(row.referee1Name)}, ${sql(row.referee1Company)},
    ${sql(row.referee1Mobile)}, ${sql(row.referee1Email)}, ${sql(row.referee2Name)}, ${sql(row.referee2Company)},
    ${sql(row.referee2Mobile)}, ${sql(row.referee2Email)}, ${sql(row.declarationConfirmed)},
    ${sql(row.syncStatus)}, ${sql(row.tallyUrl)}
  );`;
}

const workspace = buildWorkspace("2026-12-16");
if (workspace.tenant.packDestinationEmail !== PACK_DESTINATION_EMAIL) {
  throw new Error("Pack destination drifted");
}

const seed = `-- Fictional sample workspace for local Supabase.
-- 33 invented candidates. Do not paste a real tracker export here.
-- Generated for as-of 2026-12-16 (Australia/Perth). DOT dates and last-call
-- flags are absolute, so re-run scripts/render-sql.ts if you need them
-- recent again. The app's no-Supabase preview rebuilds dates from today.

insert into tenants (id, name, slug, pack_destination_email)
values (${sql(TENANT_ID)}, 'NUCREW', 'nucrew', ${sql(PACK_DESTINATION_EMAIL)});

${workspace.candidates.map(insertCandidate).join("\n")}

${workspace.references.map(insertReference).join("\n")}

${workspace.mcDriver.map((row) => insertForm("mc_driver_checklists", row, true)).join("\n")}

${workspace.allRole.map((row) => insertForm("all_role_checklists", row, false)).join("\n")}
`;

mkdirSync("supabase/migrations", { recursive: true });
writeFileSync("supabase/migrations/20261216140000_init.sql", migration);
writeFileSync("supabase/seed.sql", seed);
console.log(
  `Wrote migration and seed for ${workspace.candidates.length} candidates.`,
);
