-- MedUp — médico e gestão podem mandar o aviso do app (só o campo notif do ambiente; medup_write não mexe em mais nada dessa tabela).
create or replace function public.medup_session_save(p_session text, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.medup_members;
begin
  m := medup_session_member(p_session);
  if m.role = 'gestao' then
    return medup_write(m.workspace_id, p_table, p_row, array['medup_workspaces','medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts',
      'medup_appointments','medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_videos','medup_activity']);
  end if;
  return medup_write(m.workspace_id, p_table, p_row, array['medup_workspaces','medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts',
    'medup_appointments','medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_activity']);
end $$;
grant execute on function public.medup_session_save(text, text, jsonb) to anon, authenticated;
