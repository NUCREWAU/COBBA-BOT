-- NUCREW pay-rate cards by financial year. Approved quotes snapshot the card they used.
create table if not exists pay_rate_cards (
  fy text primary key,
  margin_pct numeric not null,
  rates jsonb not null,
  updated_at timestamptz not null default now()
);

alter table pay_rate_cards enable row level security;
