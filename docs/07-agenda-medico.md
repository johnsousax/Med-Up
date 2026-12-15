# 07 · Agenda do médico cadastrado

A agenda é o que faz o modelo funcionar com vários médicos: cada um diz quando atende, o sistema distribui consultas, plantões e visitas, e a gestão vê os buracos da escala.

No app do médico: aba **Agenda**, com quatro vistas: **Dia · Semana · Horários · Plantões**. O seletor no topo ("Entrar como") troca o médico na demonstração.

## As 16 funções e o status no protótipo

| # | Função | Status |
|---|---|---|
| 1 | **Horário semanal fixo** por dia e tipo de atendimento | ✅ Horários: adicionar e remover faixas |
| 2 | **Escala do plantão 24h** (turnos de 12h) com alerta de turno sem médico | ✅ Plantões + painel de gestão |
| 3 | **Status no plantão** (disponível/pausa) | ✅ Botão no início do app do médico |
| 4 | **Agenda do dia** com linha do tempo e entrada na consulta | ✅ Dia: consultas, plantão e folgas em ordem, com "Atendido" e "Faltou" |
| 5 | **Tipos com duração própria** (teleconsulta 20, retorno 15, especialista 30, visita 60) | ✅ Usado no cálculo dos horários livres |
| 6 | **Intervalos e pausas** | ✅ Feitos por faixas separadas (ex.: 08–12 e 13–17) |
| 7 | **Folgas, férias e feriados** | ✅ Folga de dia inteiro ou por horário. Feriados de São Luís: falta cadastrar a lista |
| 8 | **Troca de plantão** (pedir, assumir, gestão aprova) | ✅ Pedir troca, assumir turno aberto, escalar pela gestão |
| 9 | **Visitas no mapa** com rota | 🟡 Lista e etapas prontas; mapa real e rota na Fase 2 |
| 10 | **Confirmação automática** 24h e 2h antes | 🟡 Paciente confirma no app; envio automático por WhatsApp na Fase 2 |
| 11 | **Remarcar e cancelar** com prazo mínimo | ✅ Cancelamento até 2h antes, vaga volta à agenda |
| 12 | **Lista de espera** | ⏳ Fase 2 |
| 13 | **Faltas** | ✅ "Faltou" na agenda do dia |
| 14 | **Limites do plano** na hora de marcar | ✅ Especialista incluso no Casa, preço nos outros |
| 15 | **Google Agenda** (só "ocupado") | ⏳ Fase 2 |
| 16 | **Relatório de ocupação** | 🟡 Semana mostra consultas e horários livres por dia; relatório mensal na Fase 2 |

## Como os horários livres são calculados (`freeSlots` em `js/base.js`)
Para um médico, um dia e os tipos permitidos:
1. Pega as faixas de `medup_availability_rules` daquele dia da semana.
2. Fatia cada faixa pela duração do tipo.
3. Remove o que bate com: consultas não canceladas, folgas (`medup_availability_exceptions`) e plantões (`medup_shifts`) do médico.
4. Remove horários com menos de 30 min de antecedência.

O paciente só vê esse resultado. Quando o médico muda os horários, a próxima pessoa que abrir o agendamento já vê a mudança.

## Dados
`medup_availability_rules`, `medup_availability_exceptions`, `medup_shifts`, `medup_appointments`. Ver `04-banco-de-dados.md`.

## Próximos passos da agenda
- Lista de espera com aviso automático quando abrir vaga.
- Lembretes automáticos por WhatsApp oficial (24h e 2h antes) e aviso ao médico 15 min antes.
- Feriados nacionais e de São Luís.
- Sincronizar com Google Agenda só como "ocupado".
- Relatório mensal: horas abertas, horas usadas, consultas, faltas.
