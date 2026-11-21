begin;

create temporary table customer_phone_merge on commit drop as
select id,
       first_value(id) over (
         partition by regexp_replace(phone, '\D', '', 'g')
         order by created_at, id
       ) as canonical_id
from public.customers
where regexp_replace(phone, '\D', '', 'g') <> '';

update public.appointments a
set customer_id = m.canonical_id
from customer_phone_merge m
where a.customer_id = m.id and m.id <> m.canonical_id;

update public.orders o
set customer_id = m.canonical_id
from customer_phone_merge m
where o.customer_id = m.id and m.id <> m.canonical_id;

delete from public.customers c
using customer_phone_merge m
where c.id = m.id and m.id <> m.canonical_id;

alter table public.customers
  add column if not exists phone_normalized text
    generated always as (regexp_replace(phone, '\D', '', 'g')) stored,
  add column if not exists notes text,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists customers_phone_normalized_uidx
  on public.customers(phone_normalized)
  where phone_normalized <> '';

alter table public.services
  add column if not exists category text;

alter table public.appointments
  add column if not exists service_name_snapshot text,
  add column if not exists service_category_snapshot text,
  add column if not exists service_price_snapshot numeric(10,2),
  add column if not exists service_duration_snapshot integer,
  add column if not exists source text not null default 'platform';

update public.appointments a
set service_name_snapshot = s.name,
    service_category_snapshot = s.category,
    service_price_snapshot = s.price,
    service_duration_snapshot = s.duration_minutes
from public.services s
where a.service_id = s.id
  and (a.service_name_snapshot is null or a.service_category_snapshot is null or a.service_price_snapshot is null or a.service_duration_snapshot is null);

alter table public.appointments
  alter column service_name_snapshot set not null,
  alter column service_price_snapshot set not null,
  alter column service_duration_snapshot set not null;

alter table public.products
  add column if not exists gallery_urls text[] not null default '{}',
  add column if not exists reserved_quantity integer not null default 0 check (reserved_quantity >= 0);

alter table public.order_items
  add column if not exists product_name_snapshot text;

update public.order_items i
set product_name_snapshot = p.name
from public.products p
where i.product_id = p.id and i.product_name_snapshot is null;

alter table public.order_items
  alter column product_name_snapshot set not null;

with pending_reservations as (
  select i.product_id, sum(i.quantity)::integer as quantity
  from public.order_items i
  join public.orders o on o.id = i.order_id
  where o.payment_status <> 'paid' and o.status <> 'cancelled'
  group by i.product_id
)
update public.products p
set stock_quantity = p.stock_quantity + r.quantity,
    reserved_quantity = r.quantity,
    updated_at = now()
from pending_reservations r
where p.id = r.product_id;

alter table public.orders
  add column if not exists source text not null default 'store',
  add column if not exists payment_method text;

alter table public.payments
  add column if not exists customer_id uuid references public.customers(id),
  add column if not exists service_id uuid references public.services(id),
  add column if not exists payment_method text,
  add column if not exists source text not null default 'store',
  add column if not exists description text;

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  description text,
  original_url text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolio_items enable row level security;
drop policy if exists "public can read active portfolio" on public.portfolio_items;
create policy "public can read active portfolio"
  on public.portfolio_items for select using (active);
drop policy if exists "admins manage portfolio" on public.portfolio_items;
create policy "admins manage portfolio"
  on public.portfolio_items for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('marechal-media', 'marechal-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read Marechal media" on storage.objects;
create policy "public read Marechal media"
  on storage.objects for select using (bucket_id = 'marechal-media');
drop policy if exists "admins upload Marechal media" on storage.objects;
create policy "admins upload Marechal media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'marechal-media' and public.is_admin());
drop policy if exists "admins update Marechal media" on storage.objects;
create policy "admins update Marechal media"
  on storage.objects for update to authenticated
  using (bucket_id = 'marechal-media' and public.is_admin())
  with check (bucket_id = 'marechal-media' and public.is_admin());
drop policy if exists "admins delete Marechal media" on storage.objects;
create policy "admins delete Marechal media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'marechal-media' and public.is_admin());

create or replace function public.available_appointment_slots(
  p_professional_id uuid,
  p_service_id uuid,
  p_day date
)
returns table(starts_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  with service_data as (
    select id, duration_minutes
    from public.services
    where id = p_service_id and active
  ),
  settings as (
    select minimum_notice_minutes, maximum_future_days
    from public.business_settings
    where id = true
  ),
  candidates as (
    select (slot.local_start at time zone 'America/Sao_Paulo') as starts_at,
           service_data.duration_minutes
    from public.business_hours h
    cross join service_data
    cross join lateral generate_series(
      p_day + h.opens_at,
      p_day + h.closes_at - make_interval(mins => service_data.duration_minutes),
      interval '30 minutes'
    ) as slot(local_start)
    where h.professional_id = p_professional_id
      and h.weekday = extract(dow from p_day)::integer
      and h.active
      and p_day >= (now() at time zone 'America/Sao_Paulo')::date
      and p_day <= (now() at time zone 'America/Sao_Paulo')::date
                 + coalesce((select maximum_future_days from settings), 60)
  )
  select c.starts_at
  from candidates c
  where c.starts_at > now() + make_interval(mins => coalesce((select minimum_notice_minutes from settings), 60))
    and not exists (
      select 1 from public.appointments a
      where a.professional_id = p_professional_id
        and a.status <> 'cancelled'
        and tstzrange(a.starts_at, a.ends_at, '[)')
            && tstzrange(c.starts_at, c.starts_at + make_interval(mins => c.duration_minutes), '[)')
    )
    and not exists (
      select 1 from public.blocked_slots b
      where b.professional_id = p_professional_id
        and tstzrange(b.starts_at, b.ends_at, '[)')
            && tstzrange(c.starts_at, c.starts_at + make_interval(mins => c.duration_minutes), '[)')
    )
  order by c.starts_at;
$$;

create or replace function public.create_appointment(
  p_professional_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_duration integer;
  v_service_name text;
  v_price numeric(10,2);
  v_ends_at timestamptz;
  v_customer_id uuid;
  v_appointment_id uuid;
  v_name text;
begin
  v_name := regexp_replace(trim(p_customer_name), '\s+', ' ', 'g');
  if v_name !~ '^\S+\s+\S+.*$' then
    raise exception 'Informe nome e sobrenome';
  end if;
  if length(regexp_replace(p_customer_phone, '\D', '', 'g')) < 8 then
    raise exception 'Telefone inválido';
  end if;

  select name, price, duration_minutes
  into v_service_name, v_price, v_duration
  from public.services
  where id = p_service_id and active;
  if v_duration is null then
    raise exception 'Serviço inválido ou indisponível';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_duration);
  if not exists (
    select 1
    from public.available_appointment_slots(p_professional_id, p_service_id, (p_starts_at at time zone 'America/Sao_Paulo')::date) s
    where s.starts_at = p_starts_at
  ) then
    raise exception 'Horário indisponível ou fora do funcionamento';
  end if;

  insert into public.customers(full_name, phone)
  values (v_name, trim(p_customer_phone))
  on conflict (phone_normalized) where phone_normalized <> ''
  do update set full_name = excluded.full_name,
                phone = excluded.phone,
                updated_at = now()
  returning id into v_customer_id;

  insert into public.appointments(
    professional_id, customer_id, service_id, starts_at, ends_at,
    customer_name, customer_phone, service_name_snapshot, service_category_snapshot,
    service_price_snapshot, service_duration_snapshot, source
  ) values (
    p_professional_id, v_customer_id, p_service_id, p_starts_at, v_ends_at,
    v_name, trim(p_customer_phone), v_service_name,
    (select category from public.services where id = p_service_id),
    v_price, v_duration, 'platform'
  ) returning id into v_appointment_id;

  return v_appointment_id;
end;
$$;

revoke all on function public.available_appointment_slots(uuid, uuid, date) from public;
grant execute on function public.available_appointment_slots(uuid, uuid, date) to anon, authenticated;
revoke all on function public.create_appointment(uuid, uuid, timestamptz, text, text) from public;
grant execute on function public.create_appointment(uuid, uuid, timestamptz, text, text) to anon, authenticated;

create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_fulfillment text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_customer_id uuid;
  v_item jsonb;
  v_product record;
  v_total numeric(10,2) := 0;
  v_quantity integer;
begin
  if length(regexp_replace(p_customer_phone, '\D', '', 'g')) < 8 then
    raise exception 'Telefone inválido';
  end if;
  if p_fulfillment not in ('pickup', 'delivery') then
    raise exception 'Modalidade de atendimento inválida';
  end if;
  if p_fulfillment = 'delivery' and not coalesce((select delivery_enabled from public.business_settings where id = true), false) then
    raise exception 'Entrega não está habilitada';
  end if;

  insert into public.customers(full_name, phone)
  values (regexp_replace(trim(p_customer_name), '\s+', ' ', 'g'), trim(p_customer_phone))
  on conflict (phone_normalized) where phone_normalized <> ''
  do update set full_name = excluded.full_name,
                phone = excluded.phone,
                updated_at = now()
  returning id into v_customer_id;

  insert into public.orders(
    customer_id, customer_name, customer_phone, fulfillment, status, payment_status, total, source
  ) values (
    v_customer_id, regexp_replace(trim(p_customer_name), '\s+', ' ', 'g'),
    trim(p_customer_phone), p_fulfillment, 'awaiting_payment', 'pending', 0, 'store'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity <= 0 then
      raise exception 'Quantidade inválida';
    end if;
    select id, name, price, stock_quantity, reserved_quantity
      into v_product
      from public.products
      where id = (v_item->>'product_id')::uuid and active
      for update;
    if v_product.id is null then
      raise exception 'Produto indisponível';
    end if;
    if v_product.stock_quantity - v_product.reserved_quantity < v_quantity then
      raise exception 'Estoque insuficiente para %', v_product.name;
    end if;

    insert into public.order_items(order_id, product_id, product_name_snapshot, quantity, unit_price)
    values (v_order_id, v_product.id, v_product.name, v_quantity, v_product.price);
    update public.products
      set reserved_quantity = reserved_quantity + v_quantity,
          updated_at = now()
      where id = v_product.id;
    v_total := v_total + (v_product.price * v_quantity);
  end loop;

  if v_total <= 0 then
    raise exception 'O pedido não contém itens';
  end if;
  update public.orders set total = v_total, updated_at = now() where id = v_order_id;
  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, jsonb) to anon, authenticated;

create or replace function public.apply_order_inventory_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
begin
  if old.payment_status <> 'paid' and new.payment_status = 'paid' then
    for v_item in select product_id, quantity from public.order_items where order_id = new.id
    loop
      update public.products
      set stock_quantity = stock_quantity - v_item.quantity,
          reserved_quantity = reserved_quantity - v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;
      insert into public.stock_movements(product_id, type, quantity, reason)
      values (v_item.product_id, 'out', v_item.quantity, 'Pedido pago ' || new.id::text);
    end loop;
    insert into public.payments(order_id, customer_id, amount, status, payment_method, source, description)
    values (new.id, new.customer_id, new.total, 'paid', new.payment_method, new.source, 'Pedido ' || new.id::text);
  elsif old.payment_status = 'paid' and new.payment_status = 'refunded' then
    for v_item in select product_id, quantity from public.order_items where order_id = new.id
    loop
      update public.products
      set stock_quantity = stock_quantity + v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;
      insert into public.stock_movements(product_id, type, quantity, reason)
      values (v_item.product_id, 'in', v_item.quantity, 'Estorno do pedido ' || new.id::text);
    end loop;
    update public.payments set status = 'refunded' where order_id = new.id and status = 'paid';
  elsif old.status <> 'cancelled' and new.status = 'cancelled' and old.payment_status <> 'paid' then
    for v_item in select product_id, quantity from public.order_items where order_id = new.id
    loop
      update public.products
      set reserved_quantity = reserved_quantity - v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_apply_inventory_change on public.orders;
create trigger orders_apply_inventory_change
after update of status, payment_status on public.orders
for each row execute function public.apply_order_inventory_change();

create or replace function public.record_appointment_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.appointment_history(appointment_id, changed_by, old_value, new_value)
  values (
    new.id,
    auth.uid(),
    case when tg_op = 'UPDATE' then to_jsonb(old) else null end,
    to_jsonb(new)
  );
  return new;
end;
$$;

drop trigger if exists appointments_history on public.appointments;
create trigger appointments_history
after insert or update on public.appointments
for each row execute function public.record_appointment_history();

create or replace function public.record_manual_service(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_amount numeric,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_professional_id uuid;
  v_service record;
  v_appointment_id uuid;
  v_name text;
begin
  if not public.is_admin() then raise exception 'Acesso restrito ao administrador'; end if;
  v_name := regexp_replace(trim(p_customer_name), '\s+', ' ', 'g');
  if v_name !~ '^\S+\s+\S+.*$' then raise exception 'Informe nome e sobrenome'; end if;
  if length(regexp_replace(p_customer_phone, '\D', '', 'g')) < 8 then raise exception 'Telefone inválido'; end if;
  if p_amount < 0 then raise exception 'Valor inválido'; end if;
  if p_payment_method not in ('cash','pix','debit_card','credit_card','other') then raise exception 'Forma de pagamento inválida'; end if;

  select id into v_professional_id from public.professionals where active order by created_at limit 1;
  if v_professional_id is null then raise exception 'Nenhum profissional ativo está configurado'; end if;
  select id,name,category,price,duration_minutes into v_service from public.services where id=p_service_id and active;
  if v_service.id is null then raise exception 'Serviço indisponível'; end if;

  insert into public.customers(full_name,phone,email)
  values(v_name,trim(p_customer_phone),nullif(trim(p_customer_email),''))
  on conflict(phone_normalized) where phone_normalized <> ''
  do update set full_name=excluded.full_name,
                phone=excluded.phone,
                email=coalesce(excluded.email,public.customers.email),
                updated_at=now()
  returning id into v_customer_id;

  insert into public.appointments(
    professional_id,customer_id,service_id,starts_at,ends_at,status,
    customer_name,customer_phone,service_name_snapshot,service_category_snapshot,
    service_price_snapshot,service_duration_snapshot,source
  ) values (
    v_professional_id,v_customer_id,v_service.id,p_starts_at,
    p_starts_at+make_interval(mins=>v_service.duration_minutes),'completed',
    v_name,trim(p_customer_phone),v_service.name,v_service.category,
    p_amount,v_service.duration_minutes,'manual'
  ) returning id into v_appointment_id;

  insert into public.payments(
    appointment_id,customer_id,service_id,amount,status,payment_method,source,description
  ) values (
    v_appointment_id,v_customer_id,v_service.id,p_amount,'paid',p_payment_method,'manual',v_service.name
  );
  return v_appointment_id;
end;
$$;

create or replace function public.record_manual_sale(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_items jsonb,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
  v_item jsonb;
  v_product record;
  v_quantity integer;
  v_total numeric(10,2) := 0;
  v_name text;
begin
  if not public.is_admin() then raise exception 'Acesso restrito ao administrador'; end if;
  v_name := regexp_replace(trim(p_customer_name), '\s+', ' ', 'g');
  if v_name !~ '^\S+\s+\S+.*$' then raise exception 'Informe nome e sobrenome'; end if;
  if length(regexp_replace(p_customer_phone, '\D', '', 'g')) < 8 then raise exception 'Telefone inválido'; end if;
  if p_payment_method not in ('cash','pix','debit_card','credit_card','other') then raise exception 'Forma de pagamento inválida'; end if;

  insert into public.customers(full_name,phone,email)
  values(v_name,trim(p_customer_phone),nullif(trim(p_customer_email),''))
  on conflict(phone_normalized) where phone_normalized <> ''
  do update set full_name=excluded.full_name,
                phone=excluded.phone,
                email=coalesce(excluded.email,public.customers.email),
                updated_at=now()
  returning id into v_customer_id;

  insert into public.orders(
    customer_id,customer_name,customer_phone,fulfillment,status,payment_status,total,payment_method,source
  ) values (v_customer_id,v_name,trim(p_customer_phone),'pickup','paid','paid',0,p_payment_method,'manual')
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity <= 0 then raise exception 'Quantidade inválida'; end if;
    select id,name,price,stock_quantity,reserved_quantity into v_product
    from public.products where id=(v_item->>'product_id')::uuid and active for update;
    if v_product.id is null then raise exception 'Produto indisponível'; end if;
    if v_product.stock_quantity-v_product.reserved_quantity < v_quantity then
      raise exception 'Estoque insuficiente para %',v_product.name;
    end if;
    insert into public.order_items(order_id,product_id,product_name_snapshot,quantity,unit_price)
    values(v_order_id,v_product.id,v_product.name,v_quantity,v_product.price);
    update public.products set stock_quantity=stock_quantity-v_quantity,updated_at=now() where id=v_product.id;
    insert into public.stock_movements(product_id,type,quantity,reason,performed_by)
    values(v_product.id,'out',v_quantity,'Venda manual '||v_order_id::text,auth.uid());
    v_total := v_total + v_product.price*v_quantity;
  end loop;
  if v_total <= 0 then raise exception 'A venda precisa conter produtos'; end if;
  update public.orders set total=v_total,updated_at=now() where id=v_order_id;
  insert into public.payments(order_id,customer_id,amount,status,payment_method,source,description)
  values(v_order_id,v_customer_id,v_total,'paid',p_payment_method,'manual','Venda manual '||v_order_id::text);
  return v_order_id;
end;
$$;

create or replace function public.settle_order(p_order_id uuid, p_payment_method text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Acesso restrito ao administrador'; end if;
  if p_payment_method not in ('cash','pix','debit_card','credit_card','other') then raise exception 'Forma de pagamento inválida'; end if;
  update public.orders
  set payment_status='paid',status='paid',payment_method=p_payment_method,updated_at=now()
  where id=p_order_id and payment_status='pending' and status <> 'cancelled';
  if not found then raise exception 'Pedido inexistente, cancelado ou já pago'; end if;
end;
$$;

revoke all on function public.record_manual_service(text,text,text,uuid,timestamptz,numeric,text) from public;
revoke all on function public.record_manual_sale(text,text,text,jsonb,text) from public;
revoke all on function public.settle_order(uuid,text) from public;
grant execute on function public.record_manual_service(text,text,text,uuid,timestamptz,numeric,text) to authenticated;
grant execute on function public.record_manual_sale(text,text,text,jsonb,text) to authenticated;
grant execute on function public.settle_order(uuid,text) to authenticated;

do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['appointments','services','products','customers','orders','payments','portfolio_items','business_hours']
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;

commit;
