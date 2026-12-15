-- =====================================================================
-- MedUp — protótipo funcional (dez/2026) — parte 1 de 3: tabelas
-- Banco provisório: projeto Supabase do Katalogu (xrejrjdlsvlnjrravlxd).
-- Tudo do MedUp usa o prefixo medup_ e não toca nas tabelas do Katalogu.
--
-- Segurança do protótipo:
--  * RLS ligado em todas as tabelas, sem políticas: anon e authenticated
--    não leem nem escrevem nada diretamente.
--  * Todo acesso passa por duas funções, medup_state (ler) e medup_save
--    (gravar), que exigem a chave secreta (uuid) do ambiente de
--    demonstração. Quem não tem a chave não vê nada.
--  * Nada é apagado: remover = preencher deleted_at (exclusão lógica),
--    o que também deixa histórico para auditoria.
--  * Reiniciar a demonstração = o app gera uma chave nova.
--  * Dados fictícios. Não usar com pacientes reais.
-- =====================================================================

create table if not exists public.medup_workspaces (
  id uuid primary key default gen_random_uuid(),
  key uuid not null unique,
  rev bigint not null default 1,
  notif jsonb,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.medup_plans (
  code text primary key,
  name text not null,
  price numeric(10,2) not null,
  features jsonb not null default '[]'::jsonb,
  limits jsonb not null default '{}'::jsonb,
  tag text,
  sort int not null default 0
);

create table if not exists public.medup_patients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  titular_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  age int check (age between 0 and 130),
  relation text not null default 'titular',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.medup_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  holder_name text not null,
  plan_code text not null references public.medup_plans(code),
  status text not null default 'ativa' check (status in ('ativa','inadimplente','cancelada')),
  is_main boolean not null default false,
  started_at timestamptz not null default now(),
  next_charge_at timestamptz
);

create table if not exists public.medup_payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  subscription_id uuid references public.medup_subscriptions(id) on delete cascade,
  amount numeric(10,2) not null,
  method text not null default 'pix',
  status text not null default 'pago' check (status in ('pendente','pago','falhou','estornado')),
  paid_at timestamptz not null default now()
);

create table if not exists public.medup_doctors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  name text not null,
  crm text,
  uf text not null default 'MA',
  rqe text,
  specialty text not null,
  role text not null default 'especialista' check (role in ('referencia','plantao','especialista','visitas')),
  status text not null default 'ativo' check (status in ('em_validacao','ativo','inativo')),
  online boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.medup_availability_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  doctor_id uuid not null references public.medup_doctors(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time text not null check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  end_time text not null check (end_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  kind text not null default 'teleconsulta' check (kind in ('teleconsulta','retorno','especialista','visita')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.medup_availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  doctor_id uuid not null references public.medup_doctors(id) on delete cascade,
  day date not null,
  start_time text check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  end_time text check (end_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  reason text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.medup_shifts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  doctor_id uuid references public.medup_doctors(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'escalado' check (status in ('escalado','troca_pedida','descoberto')),
  created_at timestamptz not null default now()
);

create table if not exists public.medup_appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_name text not null,
  doctor_id uuid references public.medup_doctors(id) on delete set null,
  specialty text,
  kind text not null default 'especialista' check (kind in ('teleconsulta','retorno','especialista','visita')),
  starts_at timestamptz not null,
  duration_min int not null default 30 check (duration_min between 5 and 240),
  status text not null default 'agendada' check (status in ('agendada','confirmada','realizada','cancelada','falta')),
  price numeric(10,2),
  created_at timestamptz not null default now()
);

create table if not exists public.medup_queue (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_name text not null,
  symptom text,
  since_label text,
  status text not null default 'aguardando' check (status in ('aguardando','em_consulta','finalizada','cancelada')),
  doctor_name text,
  notes text,
  rating smallint check (rating between 1 and 5),
  auto boolean not null default false,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);

create table if not exists public.medup_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  queue_id uuid,
  patient_name text,
  type text not null check (type in ('Receita','Atestado','Exame')),
  title text not null,
  body text,
  issued_by text,
  issued_at timestamptz not null default now()
);

create table if not exists public.medup_home_visits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_name text not null,
  address text,
  day_label text,
  time_label text,
  reason text,
  status text not null default 'agendada' check (status in ('agendada','a_caminho','em_atendimento','concluida','cancelada')),
  doctor_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.medup_medications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_name text not null,
  name text not null check (char_length(name) between 1 and 120),
  dose text,
  instructions text,
  times text[] not null default '{}',
  stock int check (stock >= 0),
  per_dose int not null default 1 check (per_dose between 1 and 20),
  active boolean not null default true,
  source text not null default 'manual' check (source in ('manual','receita','foto','assistente')),
  created_at timestamptz not null default now()
);

create table if not exists public.medup_dose_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  medication_id uuid not null references public.medup_medications(id) on delete cascade,
  scheduled_at timestamptz not null,
  status text not null check (status in ('tomei','adiada','pulada')),
  snooze_until timestamptz,
  logged_at timestamptz not null default now()
);

create table if not exists public.medup_health_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  patient_name text not null,
  kind text not null check (kind in ('pressao','glicemia','peso','sintoma')),
  value text not null,
  logged_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.medup_ai_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  text text not null check (char_length(text) <= 4000),
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.medup_videos (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  title text not null,
  theme text,
  duration_s int,
  status text not null default 'planejado' check (status in ('planejado','roteiro','em_revisao','aprovado','publicado')),
  publish_date date,
  video_url text,
  reviewer text,
  views int not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.medup_activity (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.medup_workspaces(id) on delete cascade,
  txt text not null check (char_length(txt) <= 300),
  created_at timestamptz not null default now()
);

-- índices por ambiente
do $$
declare t text;
begin
  foreach t in array array['medup_patients','medup_subscriptions','medup_payments','medup_doctors',
    'medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments',
    'medup_queue','medup_documents','medup_home_visits','medup_medications','medup_dose_logs',
    'medup_health_logs','medup_ai_messages','medup_videos','medup_activity'] loop
    execute format('create index if not exists %I on public.%I (workspace_id)', t || '_ws_idx', t);
  end loop;
end $$;
create index if not exists medup_dose_logs_med_idx on public.medup_dose_logs (medication_id, scheduled_at);
create index if not exists medup_rules_doctor_idx on public.medup_availability_rules (doctor_id);
create index if not exists medup_exceptions_doctor_idx on public.medup_availability_exceptions (doctor_id);
create index if not exists medup_shifts_doctor_idx on public.medup_shifts (doctor_id);
create index if not exists medup_appointments_doctor_idx on public.medup_appointments (doctor_id, starts_at);
create index if not exists medup_payments_sub_idx on public.medup_payments (subscription_id);
create index if not exists medup_subscriptions_plan_idx on public.medup_subscriptions (plan_code);

-- RLS fechado: só as funções abaixo acessam
do $$
declare t text;
begin
  foreach t in array array['medup_workspaces','medup_plans','medup_patients','medup_subscriptions','medup_payments',
    'medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments',
    'medup_queue','medup_documents','medup_home_visits','medup_medications','medup_dose_logs','medup_health_logs',
    'medup_ai_messages','medup_videos','medup_activity'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- planos (preços definidos em 14/12/2026)
insert into public.medup_plans (code, name, price, features, limits, tag, sort) values
 ('essencial','Essencial',149.90,
  '["Plantão 24h com triagem","Médico de referência","Receitas e atestados digitais","Assistente de remédios","Desconto em especialistas"]',
  '{"dependents":0,"specialist_included":0,"visits_per_month":0,"specialist_price":128}', null, 1),
 ('familia','Família',299.90,
  '["Titular + até 3 dependentes","Tudo do Essencial","Pediatria no plano","Alerta de remédio para o cuidador"]',
  '{"dependents":3,"specialist_included":0,"visits_per_month":0,"specialist_price":128}', 'Mais escolhido', 2),
 ('casa','Casa',499.90,
  '["Tudo do Família","1 especialista por mês","Visitas médicas em casa","Prioridade no agendamento"]',
  '{"dependents":3,"specialist_included":1,"visits_per_month":2,"specialist_price":128}', null, 3)
on conflict (code) do nothing;

