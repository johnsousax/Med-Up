-- MedUp — protótipo: dados de exemplo e funções de acesso por chave (parte 2 de 3).
-- ---------------------------------------------------------------------
-- dados de exemplo de cada ambiente novo
-- ---------------------------------------------------------------------
-- (security invoker: só funciona chamada de dentro de medup_state)
create or replace function public.medup_seed(p_ws uuid)
returns void language plpgsql set search_path = public, pg_temp as $$
declare
  d0 date := (now() at time zone 'America/Sao_Paulo')::date;
  mar uuid := gen_random_uuid();
  hel uuid := gen_random_uuid(); ric uuid := gen_random_uuid(); cam uuid := gen_random_uuid();
  raf uuid := gen_random_uuid(); pau uuid := gen_random_uuid(); bea uuid := gen_random_uuid();
  tia uuid := gen_random_uuid(); luc uuid := gen_random_uuid(); hen uuid := gen_random_uuid();
  mvi uuid := gen_random_uuid(); and_ uuid := gen_random_uuid(); fel uuid := gen_random_uuid();
  los uuid := gen_random_uuid(); met uuid := gen_random_uuid();
  i int; dd date; wd int; dayDoc uuid; nightDoc uuid;
begin
  -- paciente titular e dependentes
  insert into medup_patients (id, workspace_id, name, age, relation) values (mar, p_ws, 'Marina Costa', 34, 'titular');
  insert into medup_patients (workspace_id, titular_id, name, age, relation) values
    (p_ws, mar, 'João', 7, 'filho'), (p_ws, mar, 'Ana', 4, 'filha');

  -- equipe médica (nomes e CRMs fictícios)
  insert into medup_doctors (id, workspace_id, name, crm, rqe, specialty, role, status, online) values
    (hel, p_ws, 'Dra. Helena Duarte', '00001', null, 'Clínica geral', 'referencia', 'ativo', true),
    (ric, p_ws, 'Dr. Ricardo Pinto', '00002', null, 'Clínica geral', 'plantao', 'ativo', true),
    (cam, p_ws, 'Dra. Camila Souza', '00003', null, 'Clínica geral', 'plantao', 'ativo', false),
    (raf, p_ws, 'Dr. Rafael Moura', '00004', '0041', 'Cardiologia', 'especialista', 'ativo', false),
    (pau, p_ws, 'Dra. Paula Lins', '00005', '0051', 'Pediatria', 'especialista', 'ativo', true),
    (bea, p_ws, 'Dra. Beatriz Sales', '00006', '0061', 'Dermatologia', 'especialista', 'ativo', false),
    (tia, p_ws, 'Dr. Tiago Ramos', '00007', '0071', 'Ortopedia', 'especialista', 'ativo', false),
    (luc, p_ws, 'Dra. Luciana Prado', '00008', '0081', 'Ginecologia', 'especialista', 'ativo', false),
    (hen, p_ws, 'Dr. Henrique Alves', '00009', '0091', 'Psiquiatria', 'especialista', 'ativo', false),
    (mvi, p_ws, 'Dr. Marcos Vieira', '00010', '0101', 'Neurologia', 'especialista', 'ativo', false),
    (and_, p_ws, 'Dr. André Castro', '00011', null, 'Medicina de família', 'visitas', 'ativo', true),
    (fel, p_ws, 'Dr. Felipe Rocha', '00012', null, 'Clínica geral', 'plantao', 'em_validacao', false);

  -- horários semanais (0 = domingo)
  insert into medup_availability_rules (workspace_id, doctor_id, weekday, start_time, end_time, kind)
  select p_ws, hel, w, '08:00', '12:00', 'teleconsulta' from unnest(array[1,2,4,5]) w
  union all select p_ws, hel, w, '13:00', '17:00', 'teleconsulta' from unnest(array[1,5]) w
  union all select p_ws, hel, 2, '13:00', '15:00', 'visita'
  union all select p_ws, hel, 4, '14:00', '16:00', 'visita'
  union all select p_ws, raf, w, '08:00', '12:00', 'especialista' from unnest(array[1,3,5]) w
  union all select p_ws, pau, w, '14:00', '18:00', 'especialista' from unnest(array[1,2,3,4,5]) w
  union all select p_ws, bea, w, '08:00', '12:00', 'especialista' from unnest(array[2,4]) w
  union all select p_ws, bea, w, '14:00', '17:00', 'especialista' from unnest(array[2,4]) w
  union all select p_ws, tia, w, '14:00', '18:00', 'especialista' from unnest(array[1,4]) w
  union all select p_ws, luc, w, '08:00', '12:00', 'especialista' from unnest(array[2,5]) w
  union all select p_ws, hen, w, '18:00', '21:00', 'especialista' from unnest(array[3,4]) w
  union all select p_ws, mvi, w, '14:00', '17:00', 'especialista' from unnest(array[1,3]) w
  union all select p_ws, and_, w, '09:00', '18:00', 'visita' from unnest(array[1,2,3,4,5,6]) w;

  -- folga de exemplo da Dra. Helena
  insert into medup_availability_exceptions (workspace_id, doctor_id, day, reason)
  values (p_ws, hel, d0 + 9, 'Congresso médico');

  -- escala do plantão 24h: 2 turnos por dia nos próximos 7 dias
  for i in 0..6 loop
    dd := d0 + i;
    wd := extract(dow from dd)::int;
    dayDoc := case when wd = 3 then hel when i % 2 = 0 then ric else cam end;
    nightDoc := case when i = 4 then null when i % 2 = 0 then cam else ric end;
    insert into medup_shifts (workspace_id, doctor_id, starts_at, ends_at, status) values
      (p_ws, dayDoc, (dd + time '07:00') at time zone 'America/Sao_Paulo', (dd + time '19:00') at time zone 'America/Sao_Paulo',
       case when i = 2 and dayDoc = ric then 'troca_pedida' else 'escalado' end),
      (p_ws, nightDoc, (dd + time '19:00') at time zone 'America/Sao_Paulo', (dd + 1 + time '07:00') at time zone 'America/Sao_Paulo',
       case when nightDoc is null then 'descoberto' else 'escalado' end);
  end loop;

  -- consultas já marcadas
  insert into medup_appointments (workspace_id, patient_name, doctor_id, specialty, kind, starts_at, duration_min, status) values
    (p_ws, 'Marina Rocha', hel, 'Clínica geral', 'retorno', (d0 + time '08:30') at time zone 'America/Sao_Paulo', 15, 'realizada'),
    (p_ws, 'Pedro Santos', hel, 'Clínica geral', 'teleconsulta', (d0 + time '09:00') at time zone 'America/Sao_Paulo', 20, 'realizada'),
    (p_ws, 'Carlos Mendes', hel, 'Clínica geral', 'teleconsulta', (d0 + time '16:00') at time zone 'America/Sao_Paulo', 20, 'confirmada'),
    (p_ws, 'Ana Paula Reis', hel, 'Clínica geral', 'retorno', (d0 + 1 + time '09:00') at time zone 'America/Sao_Paulo', 15, 'confirmada'),
    (p_ws, 'João Victor Lima', hel, 'Clínica geral', 'teleconsulta', (d0 + 1 + time '10:20') at time zone 'America/Sao_Paulo', 20, 'agendada'),
    (p_ws, 'Luzia Ferreira', raf, 'Cardiologia', 'especialista', (d0 + 2 + time '09:00') at time zone 'America/Sao_Paulo', 30, 'agendada');

  -- visita e documento antigos
  insert into medup_home_visits (workspace_id, patient_name, address, day_label, time_label, reason, status, doctor_name)
  values (p_ws, 'Sr. Antônio Neves', 'Rua Grande, 410 — Centro', 'Hoje', '15:00', 'Controle de pressão', 'agendada', 'Dr. André Castro');
  insert into medup_documents (workspace_id, patient_name, type, title, body, issued_by, issued_at)
  values (p_ws, 'Marina Costa', 'Receita', 'Receita — Losartana',
    E'Losartana 50 mg — 1 comprimido pela manhã, uso contínuo.\nMetformina 850 mg — 1 comprimido no almoço e 1 no jantar.\nRetorno em 30 dias com a Dra. Helena.',
    'Dra. Helena Duarte', now() - interval '16 days');

  -- remédios da Marina e histórico de doses (adesão de exemplo)
  insert into medup_medications (id, workspace_id, patient_name, name, dose, instructions, times, stock, source, created_at) values
    (los, p_ws, 'Marina Costa', 'Losartana', '50 mg', '1 comprimido pela manhã, com água', array['08:00'], 24, 'receita', now() - interval '16 days'),
    (met, p_ws, 'Marina Costa', 'Metformina', '850 mg', '1 comprimido junto com a refeição', array['12:30','19:30'], 11, 'receita', now() - interval '16 days');
  for i in 1..6 loop
    dd := d0 - i;
    insert into medup_dose_logs (workspace_id, medication_id, scheduled_at, status, logged_at)
    values (p_ws, los, (dd + time '08:00') at time zone 'America/Sao_Paulo',
            case when i = 4 then 'pulada' else 'tomei' end,
            (dd + time '08:07') at time zone 'America/Sao_Paulo');
    insert into medup_dose_logs (workspace_id, medication_id, scheduled_at, status, logged_at)
    values (p_ws, met, (dd + time '12:30') at time zone 'America/Sao_Paulo', 'tomei', (dd + time '12:41') at time zone 'America/Sao_Paulo');
    if i not in (2, 5) then
      insert into medup_dose_logs (workspace_id, medication_id, scheduled_at, status, logged_at)
      values (p_ws, met, (dd + time '19:30') at time zone 'America/Sao_Paulo', 'tomei', (dd + time '19:52') at time zone 'America/Sao_Paulo');
    end if;
  end loop;

  insert into medup_health_logs (workspace_id, patient_name, kind, value, logged_at) values
    (p_ws, 'Marina Costa', 'pressao', '13/8', now() - interval '5 days'),
    (p_ws, 'Marina Costa', 'pressao', '12/8', now() - interval '3 days'),
    (p_ws, 'Marina Costa', 'pressao', '12/7', now() - interval '1 day'),
    (p_ws, 'Marina Costa', 'glicemia', '118', now() - interval '2 days');

  -- fila de vídeos do dia (estrutura pronta, vídeos entram depois)
  insert into medup_videos (workspace_id, title, theme, duration_s, status, publish_date, reviewer) values
    (p_ws, 'Como guardar remédios em casa', 'Uso de remédios', 70, 'aprovado', d0, 'Dra. Helena Duarte'),
    (p_ws, 'Esqueci de tomar o remédio: e agora?', 'Uso de remédios', 60, 'em_revisao', d0 + 1, 'Dra. Helena Duarte'),
    (p_ws, 'Genérico, similar e de marca: qual a diferença', 'Uso de remédios', 80, 'roteiro', d0 + 2, null),
    (p_ws, 'Quanta água beber por dia', 'Rotina saudável', 60, 'planejado', d0 + 3, null),
    (p_ws, 'Caminhada de 20 minutos: o que muda no corpo', 'Rotina saudável', 75, 'planejado', d0 + 4, null),
    (p_ws, 'Pressão alta: sinais que pedem atenção', 'Doenças crônicas', 90, 'planejado', d0 + 5, null),
    (p_ws, 'Rotina para dormir melhor', 'Rotina saudável', 70, 'planejado', d0 + 6, null);

  insert into medup_activity (workspace_id, txt, created_at) values
    (p_ws, 'Visita domiciliar concluída — Renascença', now() - interval '41 minutes'),
    (p_ws, 'Dr. Ricardo Pinto finalizou um plantão', now() - interval '26 minutes'),
    (p_ws, 'Novo assinante — plano Família', now() - interval '9 minutes');
end $$;

-- ---------------------------------------------------------------------
-- leitura de uma tabela do ambiente (uso interno, security invoker)
-- ---------------------------------------------------------------------
create or replace function public.medup_rows(p_table text, p_ws uuid, p_order text default 'created_at')
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare r jsonb;
begin
  execute format('select coalesce(jsonb_agg(to_jsonb(t) - ''workspace_id'' order by t.%I), ''[]''::jsonb) from public.%I t where t.workspace_id = $1 and (to_jsonb(t) ->> ''deleted_at'') is null',
    p_order, p_table) into r using p_ws;
  return r;
end $$;

-- ---------------------------------------------------------------------
-- estado completo do ambiente (cria e popula na primeira vez)
-- ---------------------------------------------------------------------
create or replace function public.medup_state(p_key uuid, p_rev bigint default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare w public.medup_workspaces; n int;
begin
  if p_key is null then raise exception 'chave ausente'; end if;
  select * into w from medup_workspaces where key = p_key;
  if not found then
    select count(*) into n from medup_workspaces where created_at > now() - interval '10 minutes';
    if n >= 60 then raise exception 'muitos ambientes novos agora, tente em alguns minutos'; end if;
    insert into medup_workspaces (key) values (p_key) returning * into w;
    perform medup_seed(w.id);
  elsif w.last_seen_at < now() - interval '5 minutes' then
    update medup_workspaces set last_seen_at = now() where id = w.id;
  end if;
  if p_rev is not null and p_rev = w.rev then
    return jsonb_build_object('rev', w.rev, 'same', true);
  end if;
  return jsonb_build_object(
    'rev', w.rev,
    'notif', w.notif,
    'server_time', now(),
    'plans', (select coalesce(jsonb_agg(to_jsonb(p) order by p.sort), '[]'::jsonb) from medup_plans p),
    'patients', medup_rows('medup_patients', w.id),
    'subscriptions', medup_rows('medup_subscriptions', w.id, 'started_at'),
    'payments', medup_rows('medup_payments', w.id, 'paid_at'),
    'doctors', medup_rows('medup_doctors', w.id),
    'rules', medup_rows('medup_availability_rules', w.id),
    'exceptions', medup_rows('medup_availability_exceptions', w.id, 'day'),
    'shifts', medup_rows('medup_shifts', w.id, 'starts_at'),
    'appointments', medup_rows('medup_appointments', w.id, 'starts_at'),
    'queue', medup_rows('medup_queue', w.id),
    'documents', medup_rows('medup_documents', w.id, 'issued_at'),
    'visits', medup_rows('medup_home_visits', w.id),
    'medications', medup_rows('medup_medications', w.id),
    'doses', (select coalesce(jsonb_agg(to_jsonb(t) - 'workspace_id' order by t.scheduled_at), '[]'::jsonb)
              from medup_dose_logs t where t.workspace_id = w.id and t.scheduled_at > now() - interval '8 days'),
    'health', medup_rows('medup_health_logs', w.id, 'logged_at'),
    'ai', (select coalesce(jsonb_agg(x order by x->>'created_at'), '[]'::jsonb) from (
             select to_jsonb(t) - 'workspace_id' as x from medup_ai_messages t
             where t.workspace_id = w.id order by t.created_at desc limit 60) s),
    'videos', medup_rows('medup_videos', w.id, 'publish_date'),
    'activity', (select coalesce(jsonb_agg(x order by x->>'created_at' desc), '[]'::jsonb) from (
             select to_jsonb(t) - 'workspace_id' as x from medup_activity t
             where t.workspace_id = w.id order by t.created_at desc limit 40) s)
  );
end $$;

-- ---------------------------------------------------------------------
-- gravar uma linha (insere ou atualiza) numa tabela permitida
-- ---------------------------------------------------------------------
create or replace function public.medup_save(p_key uuid, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  ws uuid; n int; cols text; sets text;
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
  execute format('select count(*) from public.%I where workspace_id = $1', p_table) into n using ws;
  if n >= 3000 then raise exception 'limite do protótipo atingido nesta tabela'; end if;
  p_row := (p_row - 'workspace_id') || jsonb_build_object('workspace_id', ws);
  select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position),
         string_agg(format('%1$I = excluded.%1$I', c.column_name), ', ' order by c.ordinal_position)
           filter (where c.column_name not in ('id', 'workspace_id'))
    into cols, sets
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = p_table and p_row ? c.column_name;
  if sets is null then
    execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) on conflict (id) do nothing',
      p_table, cols) using p_row;
  else
    execute format('insert into public.%1$I as t (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) on conflict (id) do update set %3$s where t.workspace_id = $2',
      p_table, cols, sets) using p_row, ws;
  end if;
  update medup_workspaces set rev = rev + 1 where id = ws;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- permissões: só as duas funções públicas
-- ---------------------------------------------------------------------
grant execute on function public.medup_state(uuid, bigint) to anon, authenticated;
grant execute on function public.medup_save(uuid, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Manutenção (rodar manualmente no SQL Editor quando quiser limpar
-- ambientes de demonstração parados há mais de 30 dias):
--   delete from public.medup_workspaces where last_seen_at < now() - interval '30 days';
-- ---------------------------------------------------------------------
