drop policy if exists "admins manage categories" on public.categories;
create policy "admins manage categories"
on public.categories
for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "public can read active professionals" on public.professionals;
create policy "public can read active professionals"
on public.professionals
for select
using (active);

insert into public.professionals(name, active)
select 'Rodolfo', true
where not exists (
  select 1 from public.professionals where active
);

create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_delta integer,
  p_reason text default 'Ajuste manual pelo painel administrativo'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stock integer;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito ao administrador';
  end if;
  if p_delta = 0 then
    raise exception 'O ajuste precisa ser diferente de zero';
  end if;

  update public.products
  set stock_quantity = stock_quantity + p_delta,
      updated_at = now()
  where id = p_product_id
    and active
    and stock_quantity + p_delta >= 0
  returning stock_quantity into v_stock;

  if not found then
    raise exception 'Produto inexistente ou estoque insuficiente';
  end if;

  insert into public.stock_movements(product_id, type, quantity, reason, performed_by)
  values (
    p_product_id,
    case when p_delta > 0 then 'in' else 'out' end,
    abs(p_delta),
    p_reason,
    auth.uid()
  );

  return v_stock;
end;
$$;

revoke all on function public.adjust_product_stock(uuid, integer, text) from public;
grant execute on function public.adjust_product_stock(uuid, integer, text) to authenticated;
