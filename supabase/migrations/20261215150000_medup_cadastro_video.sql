-- MedUp — protótipo (parte 4): cadastro do paciente e sinalização da videochamada de teste.
-- Só cria tabelas novas e recria as duas funções públicas. Nada destrutivo.

-- Cadastro do titular (dados fictícios no protótipo; CPF guardado só mascarado)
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
    'rev', w.rev, 'notif', w.notif, 'server_time', now(),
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
             where t.workspace_id = w.id order by t.created_at desc limit 40) s)
  );
end $$;

create or replace function public.medup_save(p_key uuid, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  ws uuid; n int; cols text; sets text; ex boolean;
  allowed text[] := array['medup_patients','medup_accounts','medup_subscriptions','medup_payments','medup_doctors',
    'medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments',
    'medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_medications','medup_dose_logs',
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
  if octet_length(p_row::text) > 40000 then raise exception 'conteúdo grande demais'; end if;
  p_row := (p_row - 'workspace_id') || jsonb_build_object('workspace_id', ws);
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

grant execute on function public.medup_state(uuid, bigint) to anon, authenticated;
grant execute on function public.medup_save(uuid, text, jsonb) to anon, authenticated;
