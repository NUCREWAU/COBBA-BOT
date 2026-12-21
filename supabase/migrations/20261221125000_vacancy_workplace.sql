-- Free-text workplace / site location on a vacancy. Saved Customer Set-up sites stay the suggestions.
alter table vacancies add column if not exists workplace_text text;
