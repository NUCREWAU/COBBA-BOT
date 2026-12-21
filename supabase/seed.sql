-- Demo data: "Client A", matching the locked-in mock-ups. Invented people only.
-- Run after the migration. Then link your own login (last statement).
-- Times are relative to now(), so the demo always has an interview to decide on and some coming up.

do $$
declare
  c uuid := '00000000-0000-0000-0000-0000000000a1';
  s_a uuid := '00000000-0000-0000-0000-0000000000b1';
  s_b uuid := '00000000-0000-0000-0000-0000000000b2';
  s_h uuid := '00000000-0000-0000-0000-0000000000b3';
  v_sup uuid := '00000000-0000-0000-0000-0000000000c1';
  v_ele uuid := '00000000-0000-0000-0000-0000000000c2';
  v_acc uuid := '00000000-0000-0000-0000-0000000000c3';
  v_fit uuid := '00000000-0000-0000-0000-0000000000c4';
  vc uuid; cid uuid; i int;
begin
  insert into customers (id, name, abn, timezone, billing_on_file, terms_signed_on, brand_logo_url, setup_credit_application_done)
  values (c, 'Client A', '12 345 678 901', 'Australia/Perth', 'Visa ending 4242', current_date - 7, '/brand/cobba-hire.png', false);

  insert into hire_sites (id, customer_id, name, address) values
    (s_a, c, 'Site A', 'Kalgoorlie WA'), (s_b, c, 'Site B', 'Perth WA'), (s_h, c, 'Head office', 'Perth WA');

  insert into vacancies (id, customer_id, site_id, title, positions, work_type, industry, specialty, start_date, pay_text, hours_text, roster, must_haves, ad_option, status, jobadder_job_id, created_at) values
    (v_sup, c, s_a, 'Site Supervisor', 2, 'casual', 'Construction', 'Site supervision', current_date + 21, '$75 to $100/hr + super', '12 hrs paid per day', '2:1 FIFO', array['5+ yrs supervising','Statutory ticket','2:1 roster','WA based','Right to work','Available in 2 weeks'], 'brand', 'interview', '1730412', now() - interval '3 days'),
    (v_ele, c, s_b, 'Electrician', 1, 'casual', 'Trades and services', 'Electricians', current_date + 14, '$55/hr + super', '38 hrs', 'Mon to Fri', array['A-grade licence','Right to work'], 'none', 'shortlist', '1730413', now() - interval '2 days'),
    (v_acc, c, s_h, 'Accounts Officer', 1, 'permanent', 'Accounting', 'Accounts payable', current_date + 21, '$75,000 to $85,000 + super', 'Mon to Fri, 38 hrs', 'Standard', array['3+ yrs accounts payable','Xero','Right to work'], 'behalf', 'team_check', null, now() - interval '2 hours'),
    (v_fit, c, s_a, 'Fitter', 3, 'casual', 'Trades and services', 'Fitters', current_date + 10, '$60/hr + super', '12 hrs paid per day', '8:6', array['Trade certificate','8:6 roster','WA based','Right to work'], 'brand', 'hired', '1730398', now() - interval '11 days');

  -- Bulk candidates below the shortlist (clients only ever see the counts)
  for i in 1..552 loop
    insert into hire_candidates (first_name, last_initial) values ('Candidate', 'S') returning id into cid;
    insert into vacancy_candidates (vacancy_id, candidate_id, stage, grade) values (v_sup, cid,
      case when i <= 8 then 'interested' when i <= 60 then 'contacted' when i <= 319 then 'screened' else 'found' end::candidate_stage,
      case when i <= 14 then 'PASS' when i <= 66 then 'HOLD' when i <= 319 then 'FAIL' else null end::screen_grade);
  end loop;
  for i in 1..210 loop
    insert into hire_candidates (first_name, last_initial) values ('Candidate', 'E') returning id into cid;
    insert into vacancy_candidates (vacancy_id, candidate_id, stage, grade) values (v_ele, cid,
      case when i <= 4 then 'interested' when i <= 29 then 'contacted' when i <= 138 then 'screened' else 'found' end::candidate_stage,
      case when i <= 138 then 'PASS' else null end::screen_grade);
  end loop;
end $$;

-- Shortlisted and later: the people the client sees (invented)
create or replace function pg_temp.add_person(v uuid, first text, li text, mob text, mail text, st candidate_stage, nstars int, head text, whys text[], flg text, answers jsonb)
returns uuid language plpgsql as $$
declare cid uuid; vc uuid;
begin
  insert into hire_candidates (first_name, last_initial, mobile, email, location) values (first, li, mob, mail, 'WA') returning id into cid;
  insert into vacancy_candidates (vacancy_id, candidate_id, stage, grade, stars, headline, why, flag, shortlisted_at)
  values (v, cid, st, 'PASS', nstars, head, whys, flg, now() - (random() * interval '2 days')) returning id into vc;
  insert into form_answers (vacancy_candidate_id, answers) values (vc, answers);
  return vc;
end $$;

do $$
declare
  c uuid := '00000000-0000-0000-0000-0000000000a1';
  v_sup uuid := '00000000-0000-0000-0000-0000000000c1';
  v_ele uuid := '00000000-0000-0000-0000-0000000000c2';
  v_fit uuid := '00000000-0000-0000-0000-0000000000c4';
  f jsonb; vc uuid;
begin
  f := '[{"label":"Date of birth","value":"14/03/1984"},{"label":"Height / weight","value":"182 cm / 88 kg"},{"label":"Work rights","value":"Australian citizen"},{"label":"Criminal history","value":"None declared"},{"label":"Medical","value":"None declared"},{"label":"Licence","value":"HR · exp 2029"}]';
  vc := pg_temp.add_person(v_sup, 'Jordan', 'M', '61400000001', 'jordan.m@example.com', 'shortlisted', 5, 'Site Supervisor · 9 yrs · Perth WA', array['5+ yrs supervising','Statutory ticket','2:1 roster','WA based','Right to work','Available in 2 weeks'], null, f);
  insert into candidate_references (vacancy_candidate_id, referee_label, status, summary) values (vc, 'Shift Manager, Company B', 'done', 'strongly recommends'), (vc, 'Superintendent, Company C', 'done', 'would rehire');

  vc := pg_temp.add_person(v_sup, 'Sam', 'K', '61400000002', 'sam.k@example.com', 'interview', 5, 'Site Supervisor · 7 yrs · Kalgoorlie WA', array['5+ yrs supervising','White card','2:1 roster','WA based','Right to work','Available now'], null, f);
  insert into candidate_references (vacancy_candidate_id, referee_label, status, summary) values (vc, 'Project Manager, Company D', 'done', 'recommends'), (vc, 'Supervisor, Company E', 'done', 'would rehire');
  insert into interviews (vacancy_candidate_id, customer_id, starts_at, ends_at, mode, status) values (vc, c, date_trunc('hour', now()) + interval '2 days', date_trunc('hour', now()) + interval '2 days 30 minutes', 'teams', 'confirmed');

  vc := pg_temp.add_person(v_sup, 'Morgan', 'P', '61400000003', 'morgan.p@example.com', 'shortlisted', 3, 'Site Supervisor · 5 yrs · Bunbury WA', array['5+ yrs supervising','2:1 roster','Right to work'], 'One answer needs a person to look at it.',
    '[{"label":"Date of birth","value":"11/11/1979"},{"label":"Height / weight","value":"170 cm / 95 kg"},{"label":"Work rights","value":"Australian citizen"},{"label":"Criminal history","value":"Declared, details given"},{"label":"Medical","value":"None declared"},{"label":"Licence","value":"C · exp 2026"}]');
  insert into candidate_references (vacancy_candidate_id, referee_label, status) values (vc, 'Supervisor, Company H', 'done'), (vc, 'Referee 2', 'not_given');

  vc := pg_temp.add_person(v_sup, 'Riley', 'B', '61400000004', 'riley.b@example.com', 'interview', 5, 'Site Supervisor · 11 yrs · Perth WA', array['5+ yrs supervising','Statutory ticket','2:1 roster','WA based','Right to work','Available now'], null, f);
  insert into candidate_references (vacancy_candidate_id, referee_label, status) values (vc, 'Site Manager, Company J', 'done'), (vc, 'Superintendent, Company K', 'done');
  insert into interviews (vacancy_candidate_id, customer_id, starts_at, ends_at, mode, status, decision_prompt_sent_at) values (vc, c, now() - interval '2 hours', now() - interval '90 minutes', 'teams', 'confirmed', now() - interval '80 minutes');

  vc := pg_temp.add_person(v_sup, 'Drew', 'H', '61400000005', 'drew.h@example.com', 'shortlisted', 4, 'Site Supervisor · 6 yrs · Perth WA', array['5+ yrs supervising','2:1 roster','WA based','Right to work'], null, f);
  vc := pg_temp.add_person(v_sup, 'Jamie', 'L', '61400000006', 'jamie.l@example.com', 'shortlisted', 4, 'Site Supervisor · 8 yrs · Geraldton WA', array['5+ yrs supervising','Statutory ticket','Right to work'], null, f);

  vc := pg_temp.add_person(v_ele, 'Chris', 'W', '61400000007', 'chris.w@example.com', 'shortlisted', 4, 'Electrician · A-grade · Perth WA', array['A-grade licence','Right to work'], null, f);
  vc := pg_temp.add_person(v_ele, 'Pat', 'O', '61400000008', 'pat.o@example.com', 'shortlisted', 4, 'Electrician · 4 yrs · Perth WA', array['A-grade licence','Right to work'], null, f);

  vc := pg_temp.add_person(v_fit, 'Alex', 'T', '61400000009', 'alex.t@example.com', 'shortlisted', 4, 'Fitter · 6 yrs · Perth WA', array['Trade certificate','8:6 roster','WA based','Right to work'], null, f);
  insert into candidate_references (vacancy_candidate_id, referee_label, status, sent_at) values (vc, 'Leading Hand, Company F', 'done', now() - interval '1 day'), (vc, 'Supervisor, Company G', 'sent', now() - interval '1 day');
  vc := pg_temp.add_person(v_fit, 'Casey', 'D', '61400000010', 'casey.d@example.com', 'interview', 4, 'Fitter · 9 yrs · Perth WA', array['Trade certificate','8:6 roster','Right to work'], null, f);
  insert into interviews (vacancy_candidate_id, customer_id, starts_at, ends_at, mode, status) values (vc, c, date_trunc('hour', now()) + interval '5 days', date_trunc('hour', now()) + interval '5 days 30 minutes', 'phone', 'confirmed');
  vc := pg_temp.add_person(v_fit, 'Taylor', 'R', '61400000011', 'taylor.r@example.com', 'hired', 5, 'Fitter · 12 yrs · Perth WA', array['Trade certificate','8:6 roster','WA based','Right to work'], null, f);
  insert into onboard_handoffs (vacancy_candidate_id, customer_id, hired_at, start_date, items_done) values (vc, c, now() - interval '1 day', current_date + 10, 19);

  insert into activity (customer_id, vacancy_id, at, text) values
    (c, v_sup, now() - interval '6 hours', 'Ad live on SEEK, your brand'),
    (c, v_sup, now() - interval '5 hours', 'Ran 3 searches, 164 new people'),
    (c, v_sup, now() - interval '4 hours', 'Read 325 CVs, 14 PASS, 52 HOLD'),
    (c, v_sup, now() - interval '3 hours', 'Sent 66 texts and emails, 14 replied YES'),
    (c, v_sup, now() - interval '2 hours', 'Jordan M. replied YES, branded form sent'),
    (c, v_sup, now() - interval '1 hour', 'New SEEK applicant screened: PASS ★★★★★'),
    (c, v_ele, now() - interval '3 hours', '100k+ Database & Networks search started'),
    (c, v_ele, now() - interval '2 hours', 'Ran 3 searches, 138 screened'),
    (c, v_fit, now() - interval '1 day', 'Taylor R. hired, moved to Cobba Onboard');

  insert into searches_internal (vacancy_id, label, boolean_string, source, found) values
    (v_sup, 'Exact match', '("site supervisor" OR "construction supervisor" OR "leading hand") AND (FIFO OR "fly in" OR "2:1") AND ("white card")', 'Cobba Hire', 142),
    (v_sup, 'Broad', '(supervisor OR foreman OR superintendent) AND (site OR civil OR shutdown) AND (WA OR Perth OR Kalgoorlie) NOT (graduate OR apprentice OR trainee)', '100k+ Database & Networks', 311),
    (v_sup, 'Adjacent roles', '("leading hand" OR "crew supervisor" OR "senior operator") AND ("first aid" OR "HR licence") AND (FIFO OR rotation)', '100k+ Database & Networks', 88);
end $$;

-- Link your own login to Client A. Sign up / invite the user in Supabase Auth first, then change the email below.
insert into customer_members (user_id, customer_id, full_name, email, mobile, role)
select id, '00000000-0000-0000-0000-0000000000a1', 'Sam Lee', email, null, 'admin'
from auth.users where email = 'CHANGE-ME@yourcompany.com.au';
