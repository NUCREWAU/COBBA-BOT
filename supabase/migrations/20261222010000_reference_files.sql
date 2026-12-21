-- Optional file columns for shortlist reference attachments.
-- Safe to apply later. The portal keeps working if these columns are not on the live database yet.

alter table candidate_references add column if not exists file_url text;
alter table candidate_references add column if not exists file_name text;
