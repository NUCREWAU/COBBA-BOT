-- Discount codes are stored as SHA-256 hashes. The portal keeps working if these objects are not on the live database yet.

create table if not exists discount_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[a-f0-9]{64}$'),
  discount_percent integer not null check (discount_percent between 1 and 100),
  label text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table discount_codes enable row level security;

alter table customers add column if not exists discount_percent integer;
alter table customers add column if not exists discount_label text;
