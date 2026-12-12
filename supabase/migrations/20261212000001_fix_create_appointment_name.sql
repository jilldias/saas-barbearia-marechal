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
  if v_name = '' or v_name !~ '[[:alpha:]]' then
    raise exception 'Informe um nome válido';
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

revoke all on function public.create_appointment(uuid, uuid, timestamptz, text, text) from public;
grant execute on function public.create_appointment(uuid, uuid, timestamptz, text, text) to anon, authenticated;
