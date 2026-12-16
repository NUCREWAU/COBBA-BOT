-- COBBA BOT foundation schema.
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
  registration_form check_mark,
  letter_of_offer check_mark,
  employment_contract check_mark,
  astute_payroll check_mark,
  atd check_mark,
  whs_handbook check_mark,
  reference_1 check_mark,
  reference_2 check_mark,
  site_specific_forms check_mark,
  site_inductions check_mark,
  client_site_access_approval check_mark,
  mlg_ced check_mark,
  mlg_online_inductions check_mark,
  evolution_health_declaration check_mark,
  gold_fields_health_declaration check_mark,
  gold_fields_site_access check_mark,
  norton_induction check_mark,
  norton_medical_declaration check_mark,
  westgold_fm015 check_mark,
  westgold_fm143 check_mark,
  wapol_e18 check_mark,
  hamptons_contractor_details check_mark,
  hamptons_genesis check_mark,
  nsr_cdo check_mark,
  nsr_declaration_pending_npc check_mark,
  nsr_ohs001b check_mark,
  nsr_site_access_medical check_mark,
  nsr_medical_questionnaire check_mark,
  sigm_site_access check_mark,
  sigm_visitors check_mark,
  fm077 check_mark,
  fm022 check_mark,
  gra_ohs_fm097 check_mark,
  sig_esd_fm111 check_mark,
  empl_adm_frm_001 check_mark,
  empl_adm_frm_003 check_mark,
  obm_hse_frm_011 check_mark,
  obm_hlt_frm_001 check_mark,
  obm_hse_frm_020 check_mark,
  obm_hse_frm_035 check_mark,
  obm_statutory_declaration check_mark,
  site_008a check_mark,
  hs_009 check_mark,
  hs_055 check_mark,
  nto_site_access check_mark,
  nap_privacy_consent check_mark,
  ncchc_consent check_mark,
  aboriginal_land_rules check_mark,
  mrl_medical_declaration check_mark,
  commonwealth_stat_dec check_mark,
  inx_company_change check_mark,
  sb_hr_form_004 check_mark,
  sb_hr_form_001 check_mark,
  statutory_declaration_wa check_mark,
  bcn_adm_frm_1203 check_mark,
  bcn_whs_frm_0015 check_mark,
  frm_s_vau_co_45 check_mark,
  winyama_onboarding check_mark,
  jws_medical_declaration check_mark,
  jws_myleave check_mark,
  jws_new_staff check_mark,
  jws_uniform check_mark,
  mlg_labour_hire_table check_mark,
  medical_booking check_mark,
  medical_results check_mark,
  lab_das check_mark,
  fitness_to_drive check_mark,
  tickets_and_licences check_mark,
  white_card check_mark,
  drivers_licence check_mark,
  wa_fatigue check_mark,
  dot_check check_mark,
  passport_birth_certificate check_mark,
  pid_headshot check_mark,
  npc_stat_dec check_mark,
  vevo_check check_mark,
  ppe_issued check_mark,
  travel_flights_accommodation check_mark,
  mobilisation_pack_sent check_mark,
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
  ('registration_form', 'Registration Form', 1, 10, 'core', true, null),
  ('letter_of_offer', 'Letter of Offer', 1, 20, 'core', false, null),
  ('employment_contract', 'Employment Contract', 1, 30, 'core', false, null),
  ('astute_payroll', 'Astute Payroll', 1, 40, 'core', false, null),
  ('atd', 'ATD', 1, 50, 'core', false, null),
  ('whs_handbook', 'WHS Handbook', 1, 60, 'core', false, null),
  ('reference_1', 'Reference 1', 2, 10, 'core', true, null),
  ('reference_2', 'Reference 2', 2, 20, 'core', true, null),
  ('site_specific_forms', 'Site-specific forms', 3, 10, 'core', false, null),
  ('site_inductions', 'Site Inductions', 3, 20, 'core', false, null),
  ('client_site_access_approval', 'Client Site Access Approval', 3, 30, 'hampton_skip', false, null),
  ('mlg_ced', 'MLG CED', 3, 40, 'site_optional', false, null),
  ('mlg_online_inductions', 'MLG Online Inductions', 3, 50, 'site_optional', false, null),
  ('evolution_health_declaration', 'Evolution Health Declaration (MGO_OHS_FRM_0014 v3.1)', 3, 60, 'site_optional', false, null),
  ('gold_fields_health_declaration', 'Gold Fields Health Declaration (GFA-SUS-FM144 v2.0)', 3, 70, 'site_optional', false, null),
  ('gold_fields_site_access', 'Gold Fields Site Access Forms', 3, 80, 'site_optional', false, null),
  ('norton_induction', 'Norton Induction Request Form (NGF-WHS-TRG-FRM-079_2)', 3, 90, 'site_optional', false, null),
  ('norton_medical_declaration', 'Norton Medical Declaration', 3, 100, 'display_only', false, null),
  ('westgold_fm015', 'Westgold FM015 Site Access Request', 3, 110, 'site_optional', false, null),
  ('westgold_fm143', 'Westgold FM143 Third Party Consent to Disclose NPC Information', 3, 120, 'site_optional', false, null),
  ('wapol_e18', 'WAPOL E18 Release of Information Consent Form', 3, 130, 'site_optional', false, null),
  ('hamptons_contractor_details', 'Hamptons Contractor Details Form (HR-013 v2)', 3, 140, 'site_optional', false, null),
  ('hamptons_genesis', 'Hamptons Genesis Contractor Form', 3, 150, 'site_optional', false, null),
  ('nsr_cdo', 'NSR CDO Site Entry and Induction Request Form', 3, 160, 'site_optional', false, null),
  ('nsr_declaration_pending_npc', 'NSR Declaration Pending Police Clearance', 3, 170, 'site_optional', false, null),
  ('nsr_ohs001b', 'NSR OHS001B Prescribed and OTC Medication Declaration', 3, 180, 'site_optional', false, null),
  ('nsr_site_access_medical', 'NSR Site Access Personal Medical Details', 3, 190, 'site_optional', false, null),
  ('nsr_medical_questionnaire', 'NSR Medical Questionnaire', 3, 200, 'hampton_or_set', false, null),
  ('sigm_site_access', 'SIGM Site Access Notification Form', 3, 210, 'site_optional', false, null),
  ('sigm_visitors', 'SIGM Visitors and Short-term Access Induction Assessment', 3, 220, 'site_optional', false, null),
  ('fm077', 'FM077 Travel and Accommodation Request', 3, 230, 'site_optional', false, null),
  ('fm022', 'FM022 Stat Dec Pending NPC', 3, 240, 'site_optional', false, null),
  ('gra_ohs_fm097', 'GRA-OHS-FM097 GSM Health Declaration', 3, 250, 'site_optional', false, null),
  ('sig_esd_fm111', 'SIG-ESD-FM111 Visitors Site Access Form', 3, 260, 'site_optional', false, null),
  ('empl_adm_frm_001', 'EMPL_ADM_FRM_001 Site Entry and Travel Request', 3, 270, 'site_optional', false, null),
  ('empl_adm_frm_003', 'EMPL_ADM_FRM_003 Medical Declaration', 3, 280, 'site_optional', false, null),
  ('obm_hse_frm_011', 'OBM-HSE-FRM-011 Site Entry Request', 3, 290, 'site_optional', false, null),
  ('obm_hlt_frm_001', 'OBM-HLT-FRM-001 Medical Declaration', 3, 300, 'site_optional', false, null),
  ('obm_hse_frm_020', 'OBM-HSE-FRM-020 Village Rules Acknowledgement', 3, 310, 'site_optional', false, null),
  ('obm_hse_frm_035', 'OBM-HSE-FRM-035 Village Gym Rules', 3, 320, 'site_optional', false, null),
  ('obm_statutory_declaration', 'OBM Statutory Declaration', 3, 330, 'site_optional', false, null),
  ('site_008a', 'SITE-008a-F Contractor Visitor Site Entry Request', 3, 340, 'site_optional', false, null),
  ('hs_009', 'HS-009-F Contractor Medical Declaration', 3, 350, 'site_optional', false, null),
  ('hs_055', 'HS-055-F Site Access Personal Medical Details', 3, 360, 'site_optional', false, null),
  ('nto_site_access', 'Site Access Request (NTO-SWM-FM-70-10618)', 3, 370, 'site_optional', false, null),
  ('nap_privacy_consent', 'Privacy Consent (NAP-HRM-FM-70-21377)', 3, 380, 'site_optional', false, null),
  ('ncchc_consent', 'NCCHC Consent', 3, 390, 'site_optional', false, null),
  ('aboriginal_land_rules', 'Working on Aboriginal Land Rules of Conduct (CLC)', 3, 400, 'site_optional', false, null),
  ('mrl_medical_declaration', 'MRL-SAF-FRM-0126_01 Contractor Labour Hire Medical Declaration', 3, 410, 'site_optional', false, null),
  ('commonwealth_stat_dec', 'Commonwealth Stat Dec - Criminal Convictions', 3, 420, 'site_optional', false, null),
  ('inx_company_change', 'INX Company Change Form', 3, 430, 'display_only', false, null),
  ('sb_hr_form_004', 'SB-HR-FORM-004 SBC Contractor Employee Details', 3, 440, 'saltbush', false, null),
  ('sb_hr_form_001', 'SB-HR-FORM-001 Personal Health Declaration', 3, 450, 'saltbush', false, null),
  ('statutory_declaration_wa', 'Statutory Declaration (WA)', 3, 460, 'saltbush', false, null),
  ('bcn_adm_frm_1203', 'BCN-ADM-FRM-1203 Jaurdi Site Access Form', 3, 470, 'saltbush', false, null),
  ('bcn_whs_frm_0015', 'BCN-WHS-FRM-0015 Medical Declaration', 3, 480, 'saltbush', false, null),
  ('frm_s_vau_co_45', 'FRM-S-VAU-CO-45 Site Entry Form (GMD Update)', 3, 490, 'saltbush', false, null),
  ('winyama_onboarding', 'Winyama Employee Onboarding Form (C00-PS-00-400-1000X)', 3, 500, 'site_optional', false, null),
  ('jws_medical_declaration', 'JWS Medical Declaration Form', 3, 510, 'site_optional', false, null),
  ('jws_myleave', 'JWS MyLeave Registration Form', 3, 520, 'site_optional', false, null),
  ('jws_new_staff', 'JWS New Staff Employment Details', 3, 530, 'site_optional', false, null),
  ('jws_uniform', 'JWS New Starter Uniform Order Form', 3, 540, 'site_optional', false, null),
  ('mlg_labour_hire_table', 'MLG Labour Hire Information Table', 3, 550, 'display_only', false, null),
  ('medical_booking', 'Medical Booking', 4, 10, 'core', false, null),
  ('medical_results', 'Medical Results', 4, 20, 'core', false, null),
  ('lab_das', 'Lab DAS', 4, 30, 'core', false, null),
  ('fitness_to_drive', 'Fitness to Drive / Commercial Drivers Medical', 4, 40, 'mc_optional', false, null),
  ('tickets_and_licences', 'Tickets and Licences', 5, 10, 'core', false, null),
  ('white_card', 'White Card (front and back)', 5, 20, 'core', false, null),
  ('drivers_licence', 'Driver''s Licence (front and back)', 5, 30, 'core', false, 'MC licence'),
  ('wa_fatigue', 'WA Fatigue Management Certificate', 5, 40, 'mc_only', false, null),
  ('dot_check', 'DOT Check', 5, 50, 'core', false, null),
  ('passport_birth_certificate', 'Passport / Birth Certificate', 6, 10, 'core', true, null),
  ('pid_headshot', 'PID / Headshot', 6, 20, 'core', true, null),
  ('npc_stat_dec', 'NPC / Stat Dec', 6, 30, 'core', true, null),
  ('vevo_check', 'VEVO Check', 6, 40, 'core', true, null),
  ('ppe_issued', 'PPE Issued', 7, 10, 'core', false, null),
  ('travel_flights_accommodation', 'Travel / Flights / Accommodation', 7, 20, 'core', false, null),
  ('mobilisation_pack_sent', 'Mobilisation Pack Sent', 7, 30, 'core', true, null);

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
      checklist := checklist || label || ': ' || coalesce(status, 'BLANK') || E'\n';
    end if;
  end loop;

  checklist := rtrim(checklist, E'\n');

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
