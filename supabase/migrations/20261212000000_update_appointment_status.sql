create or replace function public.update_appointment_status(
  p_appointment_id uuid,
  p_status text
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.appointment_status;
  v_appointment public.appointments;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito ao administrador';
  end if;

  begin
    v_status := p_status::public.appointment_status;
  exception
    when invalid_text_representation then
      raise exception 'Status de agendamento inválido';
  end;

  update public.appointments
  set status = v_status,
      updated_at = now()
  where id = p_appointment_id
  returning * into v_appointment;

  return v_appointment;
end;
$$;

revoke all on function public.update_appointment_status(uuid, text) from public;
grant execute on function public.update_appointment_status(uuid, text) to authenticated;
