# Histórico de versões

## v0.2.1 — 15/12/2026
- Plantão 24h: agora dá para marcar **vários sintomas** de uma vez (antes só um), com 11 opções e campo de texto em "Outro".
- Quem vai ser atendido mostra "(você)" e a idade dos dependentes.
- Teste automático cobre a triagem com vários sintomas.

## v0.2.0 — 14/12/2026 · Protótipo funcional
- Banco de dados real (Supabase do Katalogu, tabelas `medup_*`), com RLS fechado e acesso só por funções com chave do ambiente.
- Sincronização entre aparelhos a cada 3 s, cache local e fila de envio quando a internet cai.
- **Assistente de remédios:** horários do dia, alarme com som e notificação, Tomei/Adiar/Pular, adesão de 7 dias, estoque e renovação, lembretes a partir da receita, diário de saúde, conversa com regras de segurança.
- **Agenda do médico:** dia, semana, horários semanais, folgas, plantões, pedir e assumir troca, atendido/faltou, "entrar como" outro médico.
- Agendamento do paciente com horários livres reais da agenda do médico; confirmar e cancelar consulta.
- **Vídeo do dia:** card na tela inicial, biblioteca, player e fila no painel.
- **Gestão:** abas de escala do plantão (escalar em turno aberto), médicos (cadastrar e validar CRM) e vídeo do dia.
- Visita em casa com limite mensal do plano Casa.
- Botões principais fixos no rodapé (correção do PC) e barra de rolagem visível.
- Teste automático de ponta a ponta.

## v0.1.0 — 14/12/2026 · Protótipo clicável
- Telas do paciente, do médico e da gestão com dados no navegador.
- Publicado em medup-eight.vercel.app.
