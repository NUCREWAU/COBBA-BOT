-- The candidate checklist link failed because the returned status column
-- clashed with mobilisation_items.status inside open_candidate_link.
create or replace function public.open_candidate_link(p_token text)
returns table (
  item_id uuid,
  title text,
  section_label text,
  kind text,
  status text,
  requires_document boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  mob public.mobilisations%rowtype;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 80 then
    return;
  end if;
  select * into mob from public.mobilisations where access_token = p_token;
  if mob.id is null or mob.run_state = 'archived' then
    return;
  end if;
  if mob.run_state in ('running', 'paused', 'complete') then
    update public.mobilisation_items as items
    set status = 'viewed',
        viewed_at = coalesce(items.viewed_at, now())
    where items.mobilisation_id = mob.id
      and items.status = 'sent';
  end if;
  return query
  select i.id, i.title, i.section_label, i.kind, i.status, i.requires_document
  from public.mobilisation_items i
  where i.mobilisation_id = mob.id
  order by i.section_order, i.item_order;
end;
$$;

revoke all on function public.open_candidate_link(text) from public;
grant execute on function public.open_candidate_link(text) to anon, authenticated;
