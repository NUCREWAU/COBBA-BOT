-- Per-item on/off switches. Existing rows stay in place and default to on.
-- No checklist titles, order, or template rows are rewritten.

alter table public.template_items
  add column if not exists enabled boolean not null default true;

alter table public.mobilisation_items
  add column if not exists enabled boolean not null default true;

create or replace function public.copy_template_item_enabled()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.template_item_id is not null then
    select coalesce(ti.enabled, true)
      into new.enabled
    from public.template_items ti
    where ti.id = new.template_item_id;
  end if;
  if new.enabled is null then
    new.enabled := true;
  end if;
  return new;
end;
$$;

drop trigger if exists mobilisation_items_copy_enabled on public.mobilisation_items;
create trigger mobilisation_items_copy_enabled
before insert on public.mobilisation_items
for each row execute function public.copy_template_item_enabled();
