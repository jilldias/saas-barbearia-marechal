create extension if not exists btree_gist;

create type app_role as enum ('customer', 'admin');
create type appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
create type payment_status as enum ('pending', 'paid', 'refunded');
create type order_status as enum ('awaiting_payment', 'paid', 'preparing', 'ready_for_pickup', 'shipped', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  phone text not null,
  email text,
  created_at timestamptz not null default now()
);

create table public.professionals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  price numeric(10,2) not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.business_hours (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  weekday integer not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  active boolean not null default true,
  unique (professional_id, weekday)
);

create table public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id),
  customer_id uuid references public.customers(id),
  service_id uuid not null references public.services(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status appointment_status not null default 'pending',
  customer_name text not null,
  customer_phone text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint no_overlapping_appointments exclude using gist (
    professional_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status not in ('cancelled'))
);

create table public.appointment_history (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  changed_by uuid references public.profiles(id),
  old_value jsonb,
  new_value jsonb not null,
  changed_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id),
  name text not null,
  description text,
  image_url text,
  sku text unique,
  price numeric(10,2) not null check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  type text not null check (type in ('in', 'out', 'adjustment')),
  quantity integer not null check (quantity <> 0),
  reason text,
  performed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id),
  customer_name text not null,
  customer_phone text not null,
  fulfillment text not null check (fulfillment in ('pickup', 'delivery')),
  status order_status not null default 'awaiting_payment',
  payment_status payment_status not null default 'pending',
  total numeric(10,2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id),
  appointment_id uuid references public.appointments(id),
  provider text,
  external_id text,
  amount numeric(10,2) not null check (amount >= 0),
  status payment_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id),
  channel text not null check (channel in ('whatsapp', 'email')),
  template_name text,
  recipient text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  scheduled_at timestamptz,
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create table public.business_settings (
  id boolean primary key default true,
  name text not null default 'Rodolfo Barber',
  address text,
  phone text,
  whatsapp text,
  timezone text not null default 'America/Sao_Paulo',
  minimum_notice_minutes integer not null default 60,
  maximum_future_days integer not null default 60,
  delivery_enabled boolean not null default false,
  pickup_enabled boolean not null default true
);

insert into public.business_settings (id) values (true) on conflict (id) do nothing;

create index appointments_professional_starts_idx on public.appointments(professional_id, starts_at);
create index appointments_customer_idx on public.appointments(customer_id);
create index products_category_idx on public.products(category_id);
create index orders_created_at_idx on public.orders(created_at desc);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.professionals enable row level security;
alter table public.services enable row level security;
alter table public.business_hours enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_history enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.business_settings enable row level security;

create policy "public can read active services" on public.services for select using (active);
create policy "public can read active products" on public.products for select using (active);
create policy "public can read categories" on public.categories for select using (active);
create policy "public can read business settings" on public.business_settings for select using (true);
create policy "profiles read own row" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles update own details" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');
create policy "admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage private tables" on public.customers for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage professionals" on public.professionals for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage services" on public.services for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage business hours" on public.business_hours for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage blocked slots" on public.blocked_slots for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage appointments" on public.appointments for all using (public.is_admin()) with check (public.is_admin());
create policy "admins read appointment history" on public.appointment_history for select using (public.is_admin());
create policy "admins manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage stock" on public.stock_movements for all using (public.is_admin()) with check (public.is_admin());
create policy "customers read own appointments" on public.appointments for select using (
  customer_id in (select id from public.customers where user_id = auth.uid())
);
create policy "admins manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage order items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage notifications" on public.notifications for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage settings" on public.business_settings for all using (public.is_admin()) with check (public.is_admin());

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
  v_ends_at timestamptz;
  v_customer_id uuid;
  v_id uuid;
begin
  if p_starts_at <= now() then
    raise exception 'A data do agendamento deve ser futura';
  end if;

  select duration_minutes into v_duration
  from public.services
  where id = p_service_id and active;
  if v_duration is null then
    raise exception 'Serviço inválido ou indisponível';
  end if;
  v_ends_at := p_starts_at + make_interval(mins => v_duration);

  if exists (
    select 1 from public.blocked_slots
    where professional_id = p_professional_id
      and tstzrange(starts_at, ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  ) then raise exception 'Horário bloqueado'; end if;

  insert into public.customers(full_name, phone)
  values (p_customer_name, p_customer_phone)
  returning id into v_customer_id;

  insert into public.appointments(
    professional_id, customer_id, service_id, starts_at, ends_at,
    customer_name, customer_phone
  ) values (
    p_professional_id, v_customer_id, p_service_id, p_starts_at, v_ends_at,
    p_customer_name, p_customer_phone
  ) returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_appointment(uuid, uuid, timestamptz, text, text) from public;
grant execute on function public.create_appointment(uuid, uuid, timestamptz, text, text) to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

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
  v_item jsonb;
  v_product record;
  v_total numeric(10,2) := 0;
  v_quantity integer;
begin
  if p_fulfillment not in ('pickup', 'delivery') then
    raise exception 'Modalidade de atendimento inválida';
  end if;

  insert into public.orders(
    customer_name, customer_phone, fulfillment, status, payment_status, total
  ) values (
    p_customer_name, p_customer_phone, p_fulfillment,
    'awaiting_payment', 'pending', 0
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity <= 0 then
      raise exception 'Quantidade inválida';
    end if;

    select id, name, price, stock_quantity
    into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and active
    for update;

    if v_product.id is null then
      raise exception 'Produto indisponível';
    end if;
    if v_product.stock_quantity < v_quantity then
      raise exception 'Estoque insuficiente para %', v_product.name;
    end if;

    insert into public.order_items(order_id, product_id, quantity, unit_price)
    values (v_order_id, v_product.id, v_quantity, v_product.price);

    update public.products
    set stock_quantity = stock_quantity - v_quantity,
        updated_at = now()
    where id = v_product.id;

    insert into public.stock_movements(
      product_id, type, quantity, reason
    ) values (
      v_product.id, 'out', v_quantity,
      'Reserva de estoque pelo pedido ' || v_order_id::text
    );

    v_total := v_total + (v_product.price * v_quantity);
  end loop;

  if v_total <= 0 then
    raise exception 'O pedido não contém itens';
  end if;

  update public.orders set total = v_total, updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, jsonb) to anon, authenticated;
