# 04 · Banco de dados

## Onde está
- **Provisório:** projeto Supabase do Katalogu (`xrejrjdlsvlnjrravlxd`, região us-west-2).
- Todas as tabelas e funções do MedUp começam com `medup_`. Nenhuma tabela do Katalogu foi alterada.
- SQL aplicado: `supabase/migrations/` (3 arquivos, na ordem).

## Modelo de segurança do protótipo
1. RLS ligado em **todas** as tabelas `medup_*`, **sem políticas**: a chave pública (anon) não lê nem grava nada direto. Testado: um `select` direto como `anon` devolve 0 linhas.
2. O app usa só duas funções públicas, com `security definer`:
   - `medup_state(p_key uuid, p_rev bigint)`: devolve o estado completo do ambiente, ou `{same:true}` se nada mudou. Cria e popula o ambiente na primeira vez.
   - `medup_save(p_key uuid, p_table text, p_row jsonb)`: insere ou atualiza uma linha. Só aceita as tabelas da lista `allowed`, força o `workspace_id` da chave e só atualiza linhas do próprio ambiente.
3. As funções internas (`medup_seed`, `medup_rows`) são *security invoker*: chamadas direto pela chave pública, esbarram no RLS e falham. Testado.
4. **Exclusão lógica:** nada é apagado. Remover = `deleted_at` preenchido (ou `active = false` em remédios). `medup_state` não devolve linhas removidas.
5. Proteções: chave errada é recusada; tabela fora da lista é recusada; linha acima de 20 KB é recusada; até 3.000 linhas por tabela por ambiente; até 60 ambientes novos a cada 10 minutos.

> A chave publicável (`sb_publishable_…`) está no código de propósito: ela foi feita para ficar no navegador. A segurança vem do RLS e das funções.

## Tabelas

| Tabela | O que guarda | Campos principais |
|---|---|---|
| `medup_workspaces` | Um ambiente de demonstração | `key` (segredo), `rev` (versão), `notif` (aviso entre aparelhos) |
| `medup_plans` | Planos (global) | `code`, `name`, `price`, `features`, `limits` |
| `medup_patients` | Titular e dependentes | `name`, `age`, `relation`, `titular_id`, `deleted_at` |
| `medup_subscriptions` | Assinaturas | `holder_name`, `plan_code`, `status`, `is_main`, `next_charge_at` |
| `medup_payments` | Pagamentos | `subscription_id`, `amount`, `method`, `status` |
| `medup_doctors` | Médicos | `name`, `crm`, `uf`, `rqe`, `specialty`, `role`, `status`, `online` |
| `medup_availability_rules` | Horário semanal do médico | `doctor_id`, `weekday` (0=domingo), `start_time`, `end_time`, `kind`, `deleted_at` |
| `medup_availability_exceptions` | Folgas e bloqueios | `doctor_id`, `day`, `start_time`/`end_time` (vazio = dia inteiro), `reason`, `deleted_at` |
| `medup_shifts` | Escala do plantão 24h | `doctor_id`, `starts_at`, `ends_at`, `status` (escalado, troca_pedida, descoberto) |
| `medup_appointments` | Consultas agendadas | `patient_name`, `doctor_id`, `kind`, `starts_at`, `duration_min`, `status`, `price` |
| `medup_queue` | Fila do plantão e atendimento | `patient_name`, `symptom`, `status`, `doctor_name`, `notes`, `rating`, `started_at`, `ended_at` |
| `medup_documents` | Receitas, atestados, exames | `queue_id`, `patient_name`, `type`, `title`, `body`, `issued_by`, `items` (receita estruturada, v0.4) |
| `medup_home_visits` | Visitas em casa | `address`, `day_label`, `time_label`, `reason`, `status`, `doctor_name` |
| `medup_medications` | Remédios do paciente | `name`, `dose`, `instructions`, `times[]`, `stock`, `per_dose`, `active`, `source` |
| `medup_dose_logs` | Cada dose registrada | `medication_id`, `scheduled_at`, `status` (tomei, adiada, pulada), `snooze_until` |
| `medup_health_logs` | Diário de saúde | `kind` (pressao, glicemia, peso, sintoma), `value`, `deleted_at` |
| `medup_ai_messages` | Conversa com o assistente | `role`, `text`, `payload` (botões de ação) |
| `medup_videos` | Fila do vídeo do dia | `title`, `theme`, `status`, `publish_date`, `video_url`, `reviewer`, `deleted_at` |
| `medup_activity` | Linha do tempo da operação | `txt` |
| `medup_accounts` | Cadastro do titular (v0.3) | `patient_id`, `cpf_masked` (só `***.***.XXX-YY`, o banco recusa CPF completo), `birth_date`, `phone`, `email`, `cep`, endereço, `consents` (versão, data e cada aceite), `verified_at`, `deleted_at` |
| `medup_rtc` | Sinalização da videochamada (v0.3) | `queue_id`, `offer`, `answer` (SDP em JSON, até 18 mil caracteres). `medup_state` devolve só as das últimas 3 h |

Tipos de consulta e duração: teleconsulta 20 min, retorno 15, especialista 30, visita 60.

## Dados de exemplo (criados em cada ambiente novo)
Paciente Marina Costa (34) com João (7) e Ana (4); 12 médicos (1 em validação); horários semanais de todos; uma folga da Dra. Helena; 14 turnos de plantão nos próximos 7 dias (1 turno aberto e 1 troca pedida); 6 consultas; 1 visita; 1 receita; Losartana e Metformina com 6 dias de histórico de doses; 4 registros no diário; 7 temas do vídeo do dia; 3 eventos de atividade.

## Como adicionar uma tabela
1. Criar a migração em `supabase/migrations/AAAAMMDDHHMMSS_nome.sql` com `workspace_id uuid not null references medup_workspaces(id) on delete cascade`, índice em `workspace_id`, RLS ligado e, se puder ser removida, `deleted_at timestamptz`.
2. Recriar `medup_state` incluindo a nova coleção e `medup_save` incluindo a tabela em `allowed`.
3. Incluir em `COL` no `app/js/base.js`.
4. Aplicar no Supabase e conferir com um teste como `anon` (ver abaixo).

## Teste rápido de segurança (SQL Editor)
```sql
begin;
set local role anon;
select count(*) from public.medup_medications;                 -- deve dar 0
select public.medup_save(gen_random_uuid(), 'medup_queue', '{"id":"00000000-0000-4000-8000-000000000001","patient_name":"x"}');  -- deve falhar: ambiente não encontrado
rollback;
```

## Manutenção
Limpar ambientes parados há mais de 30 dias (rodar manualmente quando quiser):
```sql
delete from public.medup_workspaces where last_seen_at < now() - interval '30 days';
```

## Migração para o banco próprio (antes do lançamento)
1. Criar projeto Supabase próprio na **região São Paulo**.
2. Reaplicar as migrações, trocando o modelo de chave por **Supabase Auth** e políticas de RLS por usuário (paciente, médico, gestão).
3. Trocar `MEDUP_CONFIG` em `app/js/config.js`.
4. Não migrar dados de demonstração. Começar vazio.
