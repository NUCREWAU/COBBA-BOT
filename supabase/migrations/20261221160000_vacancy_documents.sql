-- Private vacancy documents and structured role detail.
-- Safe to apply later. The portal keeps working if these columns are not on the live database yet.

alter table vacancies add column if not exists key_skills jsonb;
alter table vacancies add column if not exists qualifications jsonb;
alter table vacancies add column if not exists duties text;
alter table vacancies add column if not exists duration text;

insert into storage.buckets (id, name, public)
values ('vacancy-docs', 'vacancy-docs', false)
on conflict (id) do update set public = false;

create table if not exists vacancy_documents (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  customer_id uuid not null,
  file_name text not null,
  storage_path text not null,
  content_type text,
  byte_size integer,
  created_at timestamptz not null default now()
);

create index if not exists vacancy_documents_vacancy_id_idx on vacancy_documents (vacancy_id);
create index if not exists vacancy_documents_customer_id_idx on vacancy_documents (customer_id);

alter table vacancy_documents enable row level security;
