-- MedUp — protótipo (parte 3 de 3): medup_save passa a atualizar só as colunas enviadas.
-- Motivo: o upsert (insert ... on conflict) checa NOT NULL antes de resolver o conflito,
-- então uma atualização parcial (ex.: só status ou só deleted_at) falhava.
create or replace function public.medup_save(p_key uuid, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  ws uuid; n int; cols text; sets text; ex boolean;
  allowed text[] := array['medup_patients','medup_subscriptions','medup_payments','medup_doctors',
    'medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments',
    'medup_queue','medup_documents','medup_home_visits','medup_medications','medup_dose_logs',
    'medup_health_logs','medup_ai_messages','medup_videos','medup_activity'];
begin
  select id into ws from medup_workspaces where key = p_key;
  if ws is null then raise exception 'ambiente não encontrado'; end if;
  if p_table = 'medup_workspaces' then
    update medup_workspaces set notif = p_row -> 'notif', rev = rev + 1 where id = ws;
    return jsonb_build_object('ok', true);
  end if;
  if not (p_table = any(allowed)) then raise exception 'tabela não permitida'; end if;
  if p_row is null or jsonb_typeof(p_row) <> 'object' or not (p_row ? 'id') then raise exception 'linha inválida'; end if;
  if octet_length(p_row::text) > 20000 then raise exception 'conteúdo grande demais'; end if;
  p_row := (p_row - 'workspace_id') || jsonb_build_object('workspace_id', ws);
  select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position),
         string_agg(format('%1$I = r.%1$I', c.column_name), ', ' order by c.ordinal_position)
           filter (where c.column_name not in ('id', 'workspace_id'))
    into cols, sets
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = p_table and p_row ? c.column_name;
  execute format('select exists (select 1 from public.%I where id = ($1 ->> ''id'')::uuid)', p_table) into ex using p_row;
  if ex then
    -- atualização: só as colunas enviadas, e só se a linha for deste ambiente
    if sets is not null then
      execute format('update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) r where t.id = r.id and t.workspace_id = $2',
        p_table, sets) using p_row, ws;
    end if;
  else
    execute format('select count(*) from public.%I where workspace_id = $1', p_table) into n using ws;
    if n >= 3000 then raise exception 'limite do protótipo atingido nesta tabela'; end if;
    execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1)',
      p_table, cols) using p_row;
  end if;
  update medup_workspaces set rev = rev + 1 where id = ws;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.medup_save(uuid, text, jsonb) to anon, authenticated;
