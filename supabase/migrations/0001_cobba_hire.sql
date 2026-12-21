-- Cobba Hire: client portal schema
-- Run in a Supabase project hosted in the Australian region.
-- Clients only ever see their own customer's rows (row level security).
-- Search strings, FAIL reasons and internal notes live in *_internal tables that clients cannot read.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type work_type as enum ('permanent', 'contract', 'temp', 'casual');
create type ad_option as enum ('brand', 'behalf', 'none');
create type vacancy_status as enum ('lodged', 'team_check', 'searching', 'shortlist', 'interview', 'hired', 'closed');
create type candidate_stage as enum ('found', 'screened', 'contacted', 'interested', 'shortlisted', 'interview', 'hired', 'not_this_time');
create type screen_grade as enum ('PASS', 'HOLD', 'FAIL');
create type interview_mode as enum ('teams', 'phone');
create type interview_status as enum ('proposed', 'confirmed', 'reschedule_requested', 'completed', 'cancelled');
create type interview_decision as enum ('hire', 'second', 'not_this_time');
create type reference_status as enum ('not_given', 'sent', 'done');

-- ---------- Customers and their users ----------
create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abn text,
  timezone text not null default 'Australia/Perth',
  brand_logo_url text,
  brand_colour text,
  billing_on_file text,                 -- display only, e.g. 'Visa ending 4242'. Card details live with the payment provider.
  terms_signed_on date,
  ms_tenant_id text,                    -- optional: lets Cobba cross out busy times in the client's Outlook
  setup_credit_application_done boolean not null default false,
  business_address text,
  billing_email text,                   -- accounts email for instant COBBA BOT receipts and invoices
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
  active_since timestamptz,             -- anniversary date for monthly billing
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  setup_credit_check_ref text,
  approval_status text not null default 'incomplete' check (approval_status in ('incomplete', 'pending_approval', 'approved')),
  setup_submitted_at timestamptz,
  account_approved_at timestamptz,
  account_approved_by text,              -- e.g. 'hello@cobbabot.com.au'
  created_at timestamptz not null default now()
);

create table customer_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  full_name text not null,
  email text not null,
  mobile text,
  role text not null default 'admin' check (role in ('admin', 'manager', 'viewer')),
  primary key (user_id, customer_id)
);

create table sites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  name text not null,
  address text
);

-- ---------- Vacancies ----------
create table vacancies (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  site_id uuid references sites(id),
  title text not null,
  positions int not null default 1 check (positions > 0),
  work_type work_type not null,
  industry text not null,
  specialty text,
  location_id int,                      -- JobAdder Location.LocationID, e.g. 65404 Perth
  salary_type text,                     -- JobAdder Salary.Type: PerHour, PerDay, PerWeek, PerMonth, PerYear
  start_date date,
  duration text,
  pay_text text not null,
  hours_text text,
  roster text,
  remote_details jsonb,                 -- only for FIFO / DIDO / rotating rosters
  duties text,
  must_haves text[] not null default '{}',
  ad_option ad_option not null default 'brand',
  status vacancy_status not null default 'team_check',
  jobadder_job_id text unique,
  lodged_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index on vacancies (customer_id, status);

-- ---------- Candidates ----------
create table candidates (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_initial text not null,
  mobile text,                          -- international format, e.g. 61412345678
  email text,
  location text,
  years_experience int,
  opted_out boolean not null default false,  -- STOP on any channel stops all channels
  jobadder_candidate_id text unique,
  created_at timestamptz not null default now()
);

create table vacancy_candidates (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  candidate_id uuid not null references candidates(id) on delete cascade,
  stage candidate_stage not null default 'found',
  grade screen_grade,
  stars int check (stars between 1 and 5),
  headline text,                        -- e.g. 'Site Supervisor · 9 yrs · Perth WA'
  why text[] not null default '{}',     -- must-haves met, shown to the client
  flag text,                            -- a sensitive answer for a person to review. Never an automatic no.
  shortlisted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (vacancy_id, candidate_id)
);
create index on vacancy_candidates (vacancy_id, stage);

-- Internal only: never readable by clients
create table vacancy_candidates_internal (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  fail_reason text,
  notes text
);

create table searches_internal (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  label text not null,                  -- 'Exact match', 'Broad', 'Adjacent roles'
  boolean_string text not null,         -- written by Cobba, never by a person
  source text not null,                 -- 'JobAdder', 'Talent network'
  found int not null default 0,
  ran_at timestamptz not null default now()
);

create table form_answers (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  answers jsonb not null,               -- [{ "label": "Date of birth", "value": "14/03/1984" }, ...]
  submitted_at timestamptz not null default now()
);

create table candidate_references (
  id uuid primary key default gen_random_uuid(),
  vacancy_candidate_id uuid not null references vacancy_candidates(id) on delete cascade,
  referee_label text not null,          -- 'Shift Manager, Company B'
  status reference_status not null default 'sent',
  summary text,
  sent_at timestamptz,
  completed_at timestamptz
);

-- ---------- Activity (what Cobba did) ----------
create table activity (
  id bigint generated always as identity primary key,
  customer_id uuid not null references customers(id) on delete cascade,
  vacancy_id uuid references vacancies(id) on delete cascade,
  at timestamptz not null default now(),
  text text not null,
  visible_to_client boolean not null default true
);
create index on activity (vacancy_id, at desc);

-- ---------- Interviews ----------
create table interviews (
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
create index on interviews (status, ends_at);

-- ---------- Hand-over to Cobba Onboard ----------
create table onboard_handoffs (
  vacancy_candidate_id uuid primary key references vacancy_candidates(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  hired_at timestamptz not null default now(),
  start_date date,
  items_done int not null default 10,
  items_total int not null default 27
);

-- ---------- Billing receipts ----------
create table billing_receipts (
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
create index on billing_receipts (customer_id, paid_at desc);

-- ---------- Cancellation feedback ----------
create table cancellation_feedback (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  user_id uuid references auth.users(id),
  reason text not null,
  feedback text,
  period_end timestamptz,
  created_at timestamptz not null default now()
);
create index on cancellation_feedback (customer_id, created_at desc);

-- ---------- Messages log ----------
create table messages (
  id bigint generated always as identity primary key,
  candidate_id uuid references candidates(id),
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

-- Funnel counts for a vacancy, without exposing rows below the shortlist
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
alter table sites enable row level security;
alter table vacancies enable row level security;
alter table candidates enable row level security;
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
-- *_internal and messages: no client policies at all. Only the service role (server code) can read them.

create policy "members read customer" on customers for select using (is_member(id));
create policy "members read own membership" on customer_members for select using (user_id = auth.uid());
create policy "members read sites" on sites for select using (is_member(customer_id));
create policy "members read vacancies" on vacancies for select using (is_member(customer_id));

-- Clients see candidates only once they are shortlisted or later
create policy "members read shortlisted" on vacancy_candidates for select using (
  stage in ('shortlisted', 'interview', 'hired')
  and exists (select 1 from vacancies v where v.id = vacancy_id and is_member(v.customer_id))
);
create policy "members read shortlisted candidates" on candidates for select using (
  exists (
    select 1 from vacancy_candidates vc join vacancies v on v.id = vc.vacancy_id
    where vc.candidate_id = candidates.id and vc.stage in ('shortlisted', 'interview', 'hired') and is_member(v.customer_id)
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

-- Writes go through server actions using the service role after checking membership.

-- Live updates for the dashboard
alter publication supabase_realtime add table activity;
alter publication supabase_realtime add table vacancy_candidates;
