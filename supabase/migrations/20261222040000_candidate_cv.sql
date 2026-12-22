-- Optional CV / Resume fields for Hire candidates.
-- Do not apply this to the live database from the agent. The portal falls back when these columns are absent.

alter table hire_candidates add column if not exists cv_url text;
alter table hire_candidates add column if not exists resume_url text;
alter table hire_candidates add column if not exists cv_path text;

drop policy if exists "members read shortlisted" on vacancy_candidates;
create policy "members read shortlisted" on vacancy_candidates for select using (
  stage in ('contacted', 'interested', 'shortlisted', 'interview', 'hired')
  and exists (select 1 from vacancies v where v.id = vacancy_id and is_member(v.customer_id))
);

drop policy if exists "members read shortlisted hire candidates" on hire_candidates;
create policy "members read shortlisted hire candidates" on hire_candidates for select using (
  exists (
    select 1 from vacancy_candidates vc join vacancies v on v.id = vc.vacancy_id
    where vc.candidate_id = hire_candidates.id
      and vc.stage in ('contacted', 'interested', 'shortlisted', 'interview', 'hired')
      and is_member(v.customer_id)
  )
);
