# Histórico de versões

## v0.3.0 — 15/12/2026 · Cadastro e videochamada de teste
- **Cadastro do paciente** em 3 passos: dados pessoais (nome, CPF validado, nascimento 18+, celular, e-mail), endereço preenchido pelo CEP (ViaCEP), código por SMS (simulado, mostrado na tela) e aceites de termos, privacidade/LGPD e telemedicina (obrigatórios), assistente virtual e WhatsApp (opcionais).
- O CPF é conferido no aparelho e **só os últimos dígitos** vão para o banco (`***.***.247-25`); o banco recusa CPF completo.
- Perfil mostra o cadastro; o endereço vira o padrão da visita em casa. "Ver demonstração pronta (Marina)" continua disponível.
- **Videochamada real** entre o app do paciente e o do médico (WebRTC ponto a ponto, câmera e microfone dos aparelhos). A sinalização passa pelo banco (`medup_rtc`). Botões de mudo, câmera e reconectar.
- Durante a chamada o app lê o banco a cada 1 s. O vídeo não pisca quando a tela é redesenhada.
- O atendimento simulado agora espera 40 s (60 s sem médico disponível), com contagem, botão "Simular agora" e "Copiar link do médico".
- Correção: leitura do banco que chegava atrasada podia desfazer uma gravação recente por um instante.
- Tabelas novas `medup_accounts` e `medup_rtc`; câmera e microfone liberados só para o próprio site (`Permissions-Policy`).
- Teste automático novo `tests/cadastro_video.py`: cadastro completo e chamada entre dois navegadores com câmera falsa.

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
