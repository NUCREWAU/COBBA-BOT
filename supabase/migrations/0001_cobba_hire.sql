-- Cobba Hire: client portal schema (collision-safe with existing mobilisation public.sites & public.candidates)
create extension if not exists pgcrypto;

-- ---------- Enums ----------
do $$ begin
  create type work_type as enum ('permanent', 'contract', 'temp', 'casual');
exception when duplicate_object then null; end $$;
do $$ begin
  create type ad_option as enum ('brand', 'behalf', 'none');
exception when duplicate_object then null; end $$;
do $$ begin
  create type vacancy_status as enum ('lodged', 'team_check', 'searching', 'shortlist', 'interview', 'hired', 'closed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type candidate_stage as enum ('found', 'screened', 'contacted', 'interested', 'shortlisted', 'interview', 'hired', 'not_this_time');
exception when duplicate_object then null; end $$;
do $$ begin
  create type screen_grade as enum ('PASS', 'HOLD', 'FAIL');
exception when duplicate_object then null; end $$;
do $$ begin
  create type interview_mode as enum ('teams', 'phone');
exception when duplicate_object then null; end $$;
do $$ begin
  create type interview_status as enum ('proposed', 'confirmed', 'reschedule_requested', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type interview_decision as enum ('hire', 'second', 'not_this_time');
exception when duplicate_object then null; end $$;
do $$ begin
  create type reference_status as enum ('not_given', 'sent', 'done');
exception when duplicate_object then null; end $$;

-- ---------- Customers and their users ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abn text,
  timezone text not null default 'Australia/Perth',
  brand_logo_url text,
  brand_colour text,
  billing_on_file text,
  terms_signed_on date,
  ms_tenant_id text,
  setup_credit_application_done boolean not null default false,
  business_address text,
  billing_email text,
  hiring_manager_name text,
  hiring_manager_email text,
  hiring_manager_mobile text,
  mobilisation_contact_name text,
  mobilisation_contact_email text,
  mobilisation_contact_mobile text,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan_tier text check (plan_tier in ('bronze', 'silver', 'gold')),
  subscription_status text check (subscription_status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  active_since timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  setup_credit_check_ref text,
  approval_status text not null default 'incomplete' check (approval_status in ('incomplete', 'pending_approval', 'approved')),
  setup_submitted_at timestamptz,
  account_approved_at timestamptz,
  account_approved_by text,
  created_at timestamptz not null default now()
);

create table if not exists customer_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  full_name text not null,
  email text not null,
  mobile text,
  role text not null default 'admin' check (role in ('admin', 'manager', 'viewer')),
  primary key (user_id, customer_id)
);

create table if not exists hire_sites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  name text not null,
  address text
);

-- ---------- Vacancies ----------
create table if not exists vacancies (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  site_id uuid references hire_sites(id),
  title text not null,
  positions int not null default 1 check (positions > 0),
  work_type work_type not null,
  industry text not null,
  specialty text,
  location_id int,
  salary_type text,
  start_date date,
  duration text,
  pay_text text not null,
  hours_text text,
  roster text,
  remote_details jsonb,
  duties text,
  must_haves text[] not null default '{}',
  ad_option ad_option not null default 'brand',
  status vacancy_status not null default 'team_check',
  jobadder_job_id text unique,
  lodged_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_vacancies_customer_status on vacancies (customer_id, status);

-- ---------- Candidates ----------
create table if not exists hire_candidates (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_initial text not null,
  mobile text,
  email text,
  location text,
  years_experience int,
  opted_out boolean not null default false,
  jobadder_candidate_id text unique,
  created_at timestamptz not null default now()
);

create table if not exists vacancy_candidates (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  candidate_id uuid not null references hire_candidates(id) on delete cascade,
  stage candidate_stage not null default 'found',
  grade screen_grade,
  stars int check (stars between 1 and 5),
  headline text,
  why text[] not null default '{}',
  flag text,
  shortlisted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (vacancy_id, candidate_id)
);
create index if not exists idx_vacancy_candidates_vacancy_stage on vacancy_candidates (vacancy_id, stage);

create table if not exists vacancy_candidates_internal (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  fail_reason text,
  notes text
);

create table if not exists searches_internal (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  label text not null,
  boolean_string text not null,
  source text not null,
  found int not null default 0,
  ran_at timestamptz not null default now()
);

create table if not exists form_answers (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  answers jsonb not null,
  submitted_at timestamptz not null default now()
);

create table if not exists candidate_references (
  id uuid primary key default gen_random_uuid(),
  vacancy_candidate_id uuid not null references vacancy_candidates(id) on delete cascade,
  referee_label text not null,
  status reference_status not null default 'sent',
  summary text,
  sent_at timestamptz,
  completed_at timestamptz
);

-- ---------- Activity ----------
create table if not exists activity (
  id bigint generated always as identity primary key,
  customer_id uuid not null references customers(id) on delete cascade,
  vacancy_id uuid references vacancies(id) on delete cascade,
  at timestamptz not null default now(),
  text text not null,
  visible_to_client boolean not null default true
);
create index if not exists idx_activity_vacancy_at on activity (vacancy_id, at desc);

-- ---------- Interviews ----------
create table if not exists interviews (
  id uuid primary key default gen_random_uuid(),
  vacancy_candidate_id uuid not null references vacancy_candidates(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  booked_by uuid references auth.users(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  mode interview_mode not null,
  status interview_status not null default 'proposed',
  reschedule_token uuid not null default gen_random_uuid(),
  teams_join_url text,
  graph_event_id text,
  reminder_day_sent_at timestamptz,
  reminder_hour_sent_at timestamptz,
  decision_prompt_sent_at timestamptz,
  decision interview_decision,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_interviews_status_ends on interviews (status, ends_at);

-- ---------- Hand-over to Cobba Onboard ----------
create table if not exists onboard_handoffs (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  hired_at timestamptz not null default now(),
  start_date date,
  items_done int not null default 10,
  items_total int not null default 27
);

-- ---------- Billing receipts ----------
create table if not exists billing_receipts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  stripe_invoice_id text unique,
  receipt_number text not null,
  description text not null,
  subtotal_cents int not null,
  gst_cents int not null,
  total_cents int not null,
  currency text not null default 'AUD',
  paid_at timestamptz not null,
  emailed_to text not null,
  emailed_at timestamptz,
  stripe_hosted_invoice_url text,
  stripe_invoice_pdf text,
  created_at timestamptz not null default now()
);
create index if not exists idx_billing_receipts_customer_paid on billing_receipts (customer_id, paid_at desc);

-- ---------- Cancellation feedback ----------
create table if not exists cancellation_feedback (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  user_id uuid references auth.users(id),
  reason text not null,
  feedback text,
  period_end timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_cancellation_feedback_customer on cancellation_feedback (customer_id, created_at desc);

-- ---------- Messages log ----------
create table if not exists messages (
  id bigint generated always as identity primary key,
  candidate_id uuid references hire_candidates(id),
  interview_id uuid references interviews(id),
  channel text not null check (channel in ('sms', 'email')),
  direction text not null check (direction in ('out', 'in')),
  body text not null,
  provider_id text,
  at timestamptz not null default now()
);

-- ---------- Helpers ----------
create or replace function is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from customer_members m where m.customer_id = c and m.user_id = auth.uid());
$$;

create or replace function vacancy_funnel(v uuid)
returns table (found bigint, screened bigint, contacted bigint, interested bigint, shortlisted bigint)
language sql stable security definer set search_path = public as $$
  select
    count(*),
    count(*) filter (where grade is not null),
    count(*) filter (where stage in ('contacted','interested','shortlisted','interview','hired','not_this_time')),
    count(*) filter (where stage in ('interested','shortlisted','interview','hired')),
    count(*) filter (where stage in ('shortlisted','interview','hired'))
  from vacancy_candidates vc
  join vacancies va on va.id = vc.vacancy_id
  where vc.vacancy_id = v and is_member(va.customer_id);
$$;

-- ---------- Row level security ----------
alter table customers enable row level security;
alter table customer_members enable row level security;
alter table hire_sites enable row level security;
alter table vacancies enable row level security;
alter table hire_candidates enable row level security;
alter table vacancy_candidates enable row level security;
alter table vacancy_candidates_internal enable row level security;
alter table searches_internal enable row level security;
alter table form_answers enable row level security;
alter table candidate_references enable row level security;
alter table activity enable row level security;
alter table interviews enable row level security;
alter table onboard_handoffs enable row level security;
alter table messages enable row level security;
alter table billing_receipts enable row level security;
alter table cancellation_feedback enable row level security;

create policy "members read customer" on customers for select using (is_member(id));
create policy "members read own membership" on customer_members for select using (user_id = auth.uid());
create policy "members read hire sites" on hire_sites for select using (is_member(customer_id));
create policy "members read vacancies" on vacancies for select using (is_member(customer_id));

create policy "members read shortlisted" on vacancy_candidates for select using (
  stage in ('shortlisted', 'interview', 'hired')
  and exists (select 1 from vacancies v where v.id = vacancy_id and is_member(v.customer_id))
);
create policy "members read shortlisted hire candidates" on hire_candidates for select using (
  exists (
    select 1 from vacancy_candidates vc join vacancies v on v.id = vc.vacancy_id
    where vc.candidate_id = hire_candidates.id and vc.stage in ('shortlisted', 'interview', 'hired') and is_member(v.customer_id)
  )
);
create policy "members read forms" on form_answers for select using (
  exists (select 1 from vacancy_candidates vc join vacancies v on v.id = vc.vacancy_id
          where vc.id = vacancy_candidate_id and vc.stage in ('shortlisted', 'interview', 'hired') and is_member(v.customer_id))
);
create policy "members read references" on candidate_references for select using (
  exists (select 1 from vacancy_candidates vc join vacancies v on v.id = vc.vacancy_id
          where vc.id = vacancy_candidate_id and vc.stage in ('shortlisted', 'interview', 'hired') and is_member(v.customer_id))
);
create policy "members read activity" on activity for select using (visible_to_client and is_member(customer_id));
create policy "members read interviews" on interviews for select using (is_member(customer_id));
create policy "members read handoffs" on onboard_handoffs for select using (is_member(customer_id));
create policy "members read receipts" on billing_receipts for select using (is_member(customer_id));

-- Live updates for the dashboard
alter publication supabase_realtime add table activity;
alter publication supabase_realtime add table vacancy_candidates;
