-- MedUp — banco próprio no projeto nukdhyvnotaxibfiflel (18/12/2026) + login com convite + limite de gravação.
-- Só tabelas e funções com prefixo medup_; não toca em nenhuma outra tabela do projeto.
-- O login é próprio do MedUp (senha com bcrypt e sessões em medup_sessions), e não o Auth do Supabase,
-- para não misturar médicos do MedUp com os usuários dos outros sistemas deste projeto.

-- ---------- tabelas do cadastro, da videochamada e da receita estruturada ----------
create table if not exists public.medup_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_id uuid,
  cpf_masked text check (cpf_masked is null or cpf_masked ~ '^\*\*\*\.\*\*\*\.\d{3}-\d{2}$'),
  birth_date date,
  phone text check (phone is null or char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 120),
  cep text check (cep is null or cep ~ '^\d{5}-\d{3}$'),
  street text, number text, complement text, district text, city text, uf text,
  consents jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Sinalização WebRTC (oferta e resposta SDP) de cada chamada do plantão
create table if not exists public.medup_rtc (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  queue_id uuid not null references public.medup_queue(id) on delete cascade,
  offer text check (offer is null or char_length(offer) <= 18000),
  answer text check (answer is null or char_length(answer) <= 18000),
  created_at timestamptz not null default now()
);

create index if not exists medup_accounts_ws_idx on public.medup_accounts (workspace_id);
create index if not exists medup_rtc_ws_idx on public.medup_rtc (workspace_id);
create index if not exists medup_rtc_queue_idx on public.medup_rtc (queue_id);

do $$
declare t text;
begin
  foreach t in array array['medup_accounts','medup_rtc'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

alter table public.medup_documents add column if not exists items jsonb;

-- ---------- login: membros (médico/gestão), convites e sessões ----------
create table if not exists public.medup_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  pass_hash text not null,
  role text not null default 'medico' check (role in ('medico','gestao')),
  fails int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index if not exists medup_members_ws_email_idx on public.medup_members (workspace_id, lower(email)) where deleted_at is null;
create index if not exists medup_members_ws_idx on public.medup_members (workspace_id);

create table if not exists public.medup_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  token_hash text not null unique,
  role text not null default 'medico' check (role in ('medico','gestao')),
  queue_id uuid,
  expires_at timestamptz not null,
  used_by uuid,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists medup_invites_ws_idx on public.medup_invites (workspace_id);

create table if not exists public.medup_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  member_id uuid not null references public.medup_members(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists medup_sessions_ws_idx on public.medup_sessions (workspace_id);
create index if not exists medup_sessions_member_idx on public.medup_sessions (member_id);

-- limite de gravações por minuto em cada ambiente
alter table public.medup_workspaces add column if not exists rl_min timestamptz;
alter table public.medup_workspaces add column if not exists rl_n int not null default 0;

do $$
declare t text;
begin
  foreach t in array array['medup_members','medup_invites','medup_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- dados de exemplo e leitura (as mesmas do banco anterior) ----------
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

create or replace function public.medup_rows(p_table text, p_ws uuid, p_order text default 'created_at')
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare r jsonb;
begin
  execute format('select coalesce(jsonb_agg(to_jsonb(t) - ''workspace_id'' order by t.%I), ''[]''::jsonb) from public.%I t where t.workspace_id = $1 and (to_jsonb(t) ->> ''deleted_at'') is null',
    p_order, p_table) into r using p_ws;
  return r;
end $$;

create or replace function public.medup_hash(p text)
returns text language sql immutable set search_path = public, extensions, pg_temp as $$
  select encode(extensions.digest(p, 'sha256'), 'hex')
$$;

-- estado completo de um ambiente (uso interno; security invoker)
create or replace function public.medup_payload(p_ws uuid, p_rev bigint, p_role text default 'dono')
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare w public.medup_workspaces; r jsonb;
begin
  select * into w from medup_workspaces where id = p_ws;
  if p_rev is not null and p_rev = w.rev then return jsonb_build_object('rev', w.rev, 'same', true); end if;
  r := jsonb_build_object(
    'ws', w.id, 'rev', w.rev, 'notif', w.notif, 'server_time', now(),
    'plans', (select coalesce(jsonb_agg(to_jsonb(p) order by p.sort), '[]'::jsonb) from medup_plans p),
    'patients', medup_rows('medup_patients', w.id),
    'accounts', medup_rows('medup_accounts', w.id),
    'subscriptions', medup_rows('medup_subscriptions', w.id, 'started_at'),
    'payments', medup_rows('medup_payments', w.id, 'paid_at'),
    'doctors', medup_rows('medup_doctors', w.id),
    'rules', medup_rows('medup_availability_rules', w.id),
    'exceptions', medup_rows('medup_availability_exceptions', w.id, 'day'),
    'shifts', medup_rows('medup_shifts', w.id, 'starts_at'),
    'appointments', medup_rows('medup_appointments', w.id, 'starts_at'),
    'queue', medup_rows('medup_queue', w.id),
    'rtc', (select coalesce(jsonb_agg(to_jsonb(t) - 'workspace_id' order by t.created_at), '[]'::jsonb)
            from medup_rtc t where t.workspace_id = w.id and t.created_at > now() - interval '3 hours'),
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
             where t.workspace_id = w.id order by t.created_at desc limit 40) s),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'email', m.email, 'role', m.role, 'created_at', m.created_at) order by m.created_at), '[]'::jsonb)
                from medup_members m where m.workspace_id = w.id and m.deleted_at is null)
  );
  -- médico não recebe o que é só do paciente: dados de cadastro, pagamentos e conversa com o assistente
  if p_role = 'medico' then r := r || jsonb_build_object('accounts', '[]'::jsonb, 'payments', '[]'::jsonb, 'ai', '[]'::jsonb, 'members', '[]'::jsonb); end if;
  return r;
end $$;

-- gravação de uma linha (uso interno; security invoker): limite por minuto, por tabela e por tamanho
create or replace function public.medup_write(p_ws uuid, p_table text, p_row jsonb, p_allowed text[])
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare n int; cols text; sets text; ex boolean; w public.medup_workspaces;
begin
  select * into w from medup_workspaces where id = p_ws for update;
  if w.id is null then raise exception 'ambiente não encontrado'; end if;
  if w.rl_min is not null and w.rl_min > now() - interval '1 minute' then
    if w.rl_n >= 240 then raise exception 'muitas gravações em pouco tempo, tente em 1 minuto'; end if;
    update medup_workspaces set rl_n = rl_n + 1 where id = p_ws;
  else
    update medup_workspaces set rl_min = now(), rl_n = 1 where id = p_ws;
  end if;
  if p_table = 'medup_workspaces' then
    if not ('medup_workspaces' = any(p_allowed)) then raise exception 'tabela não permitida'; end if;
    update medup_workspaces set notif = p_row -> 'notif', rev = rev + 1 where id = p_ws;
    return jsonb_build_object('ok', true);
  end if;
  if not (p_table = any(p_allowed)) then raise exception 'tabela não permitida'; end if;
  if p_row is null or jsonb_typeof(p_row) <> 'object' or not (p_row ? 'id') then raise exception 'linha inválida'; end if;
  if octet_length(p_row::text) > 40000 then raise exception 'conteúdo grande demais'; end if;
  p_row := (p_row - 'workspace_id') || jsonb_build_object('workspace_id', p_ws);
  select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position),
         string_agg(format('%1$I = r.%1$I', c.column_name), ', ' order by c.ordinal_position)
           filter (where c.column_name not in ('id', 'workspace_id'))
    into cols, sets
    from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = p_table and p_row ? c.column_name;
  execute format('select exists (select 1 from public.%I where id = ($1 ->> ''id'')::uuid)', p_table) into ex using p_row;
  if ex then
    if sets is not null then
      execute format('update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) r where t.id = r.id and t.workspace_id = $2',
        p_table, sets) using p_row, p_ws;
    end if;
  else
    execute format('select count(*) from public.%I where workspace_id = $1', p_table) into n using p_ws;
    if n >= 3000 then raise exception 'limite do protótipo atingido nesta tabela'; end if;
    execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1)',
      p_table, cols) using p_row;
  end if;
  update medup_workspaces set rev = rev + 1 where id = p_ws;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- acesso do dono do ambiente (aparelho que tem a chave) ----------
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
  return medup_payload(w.id, p_rev, 'dono');
end $$;

create or replace function public.medup_save(p_key uuid, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare ws uuid;
begin
  select id into ws from medup_workspaces where key = p_key;
  if ws is null then raise exception 'ambiente não encontrado'; end if;
  return medup_write(ws, p_table, p_row, array['medup_workspaces','medup_patients','medup_accounts','medup_subscriptions','medup_payments','medup_doctors',
    'medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments',
    'medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_medications','medup_dose_logs',
    'medup_health_logs','medup_ai_messages','medup_videos','medup_activity']);
end $$;

-- dono gera convite (24 h) para um médico atender uma chamada; devolve o token só uma vez
create or replace function public.medup_invite(p_key uuid, p_role text default 'medico', p_queue uuid default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare ws uuid; tok text; n int;
begin
  select id into ws from medup_workspaces where key = p_key;
  if ws is null then raise exception 'ambiente não encontrado'; end if;
  if p_role not in ('medico','gestao') then raise exception 'papel inválido'; end if;
  select count(*) into n from medup_invites where workspace_id = ws and created_at > now() - interval '1 hour';
  if n >= 30 then raise exception 'muitos convites nesta hora, tente mais tarde'; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into medup_invites (workspace_id, token_hash, role, queue_id, expires_at)
  values (ws, medup_hash(tok), p_role, p_queue, now() + interval '24 hours');
  return jsonb_build_object('token', tok, 'ws', ws, 'expires_in', 86400);
end $$;

-- o que o convite mostra antes do login (sem dados sensíveis)
create or replace function public.medup_invite_info(p_token text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare i public.medup_invites; q public.medup_queue;
begin
  select * into i from medup_invites where token_hash = medup_hash(coalesce(p_token, ''));
  if not found then return jsonb_build_object('valid', false, 'reason', 'convite inválido'); end if;
  if i.expires_at < now() then return jsonb_build_object('valid', false, 'reason', 'convite expirado'); end if;
  select * into q from medup_queue where id = i.queue_id and workspace_id = i.workspace_id;
  return jsonb_build_object('valid', true, 'ws', i.workspace_id, 'role', i.role, 'queue_id', i.queue_id,
    'used', i.used_at is not null, 'patient', split_part(coalesce(q.patient_name, ''), ' ', 1));
end $$;

-- sessão nova (30 dias) para um membro
create or replace function public.medup_new_session(p_member public.medup_members)
returns jsonb language plpgsql set search_path = public, extensions, pg_temp as $$
declare tok text;
begin
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  insert into medup_sessions (workspace_id, member_id, token_hash, expires_at)
  values (p_member.workspace_id, p_member.id, medup_hash(tok), now() + interval '30 days');
  return jsonb_build_object('session', tok, 'ws', p_member.workspace_id, 'role', p_member.role, 'name', p_member.name, 'member', p_member.id);
end $$;

-- médico cria o acesso a partir de um convite válido
create or replace function public.medup_register(p_token text, p_name text, p_email text, p_pass text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare i public.medup_invites; m public.medup_members; r jsonb;
begin
  select * into i from medup_invites where token_hash = medup_hash(coalesce(p_token, '')) for update;
  if not found or i.expires_at < now() then raise exception 'convite inválido ou expirado'; end if;
  if i.used_at is not null then raise exception 'este convite já foi usado; entre com seu e-mail e senha'; end if;
  if char_length(coalesce(p_pass, '')) < 8 then raise exception 'a senha precisa de pelo menos 8 caracteres'; end if;
  if exists (select 1 from medup_members where workspace_id = i.workspace_id and lower(email) = lower(trim(p_email)) and deleted_at is null) then
    raise exception 'este e-mail já tem acesso; entre com a senha';
  end if;
  insert into medup_members (workspace_id, name, email, pass_hash, role)
  values (i.workspace_id, trim(p_name), lower(trim(p_email)), extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), i.role)
  returning * into m;
  update medup_invites set used_by = m.id, used_at = now() where id = i.id;
  r := medup_new_session(m);
  return r || jsonb_build_object('queue_id', i.queue_id);
end $$;

-- entrar com e-mail e senha (o ambiente vem do convite ou do aparelho); bloqueio de 15 min após 5 erros
create or replace function public.medup_login(p_email text, p_pass text, p_ws uuid default null, p_token text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare i public.medup_invites; ws uuid := p_ws; m public.medup_members; r jsonb;
begin
  if p_token is not null then
    select * into i from medup_invites where token_hash = medup_hash(p_token);
    if found and i.expires_at > now() then ws := i.workspace_id; end if;
  end if;
  if ws is null then raise exception 'e-mail ou senha incorretos'; end if;
  select * into m from medup_members where workspace_id = ws and lower(email) = lower(trim(coalesce(p_email, ''))) and deleted_at is null for update;
  if not found then perform pg_sleep(0.3); raise exception 'e-mail ou senha incorretos'; end if;
  if m.locked_until is not null and m.locked_until > now() then raise exception 'muitas tentativas; tente de novo em alguns minutos'; end if;
  if m.pass_hash <> extensions.crypt(coalesce(p_pass, ''), m.pass_hash) then
    update medup_members set fails = fails + 1, locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end where id = m.id;
    raise exception 'e-mail ou senha incorretos';
  end if;
  update medup_members set fails = 0, locked_until = null where id = m.id;
  if i.id is not null and i.used_at is null and i.workspace_id = ws then update medup_invites set used_by = m.id, used_at = now() where id = i.id; end if;
  r := medup_new_session(m);
  return r || jsonb_build_object('queue_id', i.queue_id);
end $$;

-- membro da sessão (uso interno)
create or replace function public.medup_session_member(p_session text)
returns public.medup_members language plpgsql set search_path = public, pg_temp as $$
declare s public.medup_sessions; m public.medup_members;
begin
  select * into s from medup_sessions where token_hash = medup_hash(coalesce(p_session, ''));
  if not found or s.revoked_at is not null or s.expires_at < now() then raise exception 'sessão expirada; entre de novo'; end if;
  select * into m from medup_members where id = s.member_id and deleted_at is null;
  if not found then raise exception 'acesso removido pelo responsável'; end if;
  if s.last_seen_at < now() - interval '5 minutes' then update medup_sessions set last_seen_at = now() where id = s.id; end if;
  return m;
end $$;

create or replace function public.medup_session_state(p_session text, p_rev bigint default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.medup_members; r jsonb;
begin
  m := medup_session_member(p_session);
  r := medup_payload(m.workspace_id, p_rev, m.role);
  return r || jsonb_build_object('me', jsonb_build_object('id', m.id, 'name', m.name, 'role', m.role, 'email', m.email));
end $$;

create or replace function public.medup_session_save(p_session text, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare m public.medup_members;
begin
  m := medup_session_member(p_session);
  if m.role = 'gestao' then
    return medup_write(m.workspace_id, p_table, p_row, array['medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts',
      'medup_appointments','medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_videos','medup_activity']);
  end if;
  return medup_write(m.workspace_id, p_table, p_row, array['medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts',
    'medup_appointments','medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_activity']);
end $$;

create or replace function public.medup_logout(p_session text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update medup_sessions set revoked_at = now() where token_hash = medup_hash(coalesce(p_session, '')) and revoked_at is null;
  return jsonb_build_object('ok', true);
end $$;

-- dono tira o acesso de um membro (exclusão lógica) e derruba as sessões dele
create or replace function public.medup_member_remove(p_key uuid, p_member uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare ws uuid;
begin
  select id into ws from medup_workspaces where key = p_key;
  if ws is null then raise exception 'ambiente não encontrado'; end if;
  update medup_members set deleted_at = now() where id = p_member and workspace_id = ws;
  update medup_sessions set revoked_at = now() where member_id = p_member and workspace_id = ws and revoked_at is null;
  update medup_workspaces set rev = rev + 1 where id = ws;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.medup_state(uuid, bigint) to anon, authenticated;
grant execute on function public.medup_save(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.medup_invite(uuid, text, uuid) to anon, authenticated;
grant execute on function public.medup_invite_info(text) to anon, authenticated;
grant execute on function public.medup_register(text, text, text, text) to anon, authenticated;
grant execute on function public.medup_login(text, text, uuid, text) to anon, authenticated;
grant execute on function public.medup_session_state(text, bigint) to anon, authenticated;
grant execute on function public.medup_session_save(text, text, jsonb) to anon, authenticated;
grant execute on function public.medup_logout(text) to anon, authenticated;
grant execute on function public.medup_member_remove(uuid, uuid) to anon, authenticated;
