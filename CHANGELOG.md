# Histórico de versões




## v0.7.0 — 18/12/2026 — App Android e alarme de remédio
- APK Android (Capacitor 8): alarmes do próprio Android para cada dose dos próximos 7 dias, com o celular bloqueado, sem internet e com o app fechado.
- Toque exclusivo do MedUp ("sobe e conversa"): 2 s no app, 20 s crescendo no alarme.
- Notificação com "Tomei" e "Lembrar em 15 min"; tocar abre a tela do alarme.
- "Testar alarme" no APK toca de verdade em 10 segundos.
- Download em medup-eight.vercel.app/apk; build automático no GitHub Actions (ramo `apk`).
- `/api/turn` aceita o app Android (CORS para `https://localhost`).
- Teste novo: `tests/nativo.py`.

## v0.6.0 — 18/12/2026 — Identidade visual própria
- Símbolo novo: o "+" que conversa (balão) com o ponto verde de "médico online".
- Logotipo "medup" em Plus Jakarta Sans ExtraBold, "up" em Azul Plantão.
- Paleta: Azul Plantão, Noite, Areia, Verde Online/Menta, Névoa, Pêssego, Âmbar e Alarme (só emergência).
- Fonte servida pelo próprio app (sem Google Fonts; funciona offline).
- Ícones do app, favicon SVG, apple-touch-icon, ícone maskable e imagem de compartilhamento 1200×630.
- Motivo "canto do balão" nos cartões principais e no chat.
- Manual em `docs/14-identidade-visual.md`; arquivos em `app/brand/`; geração em `marca/`.

## v0.5.1 — 18/12/2026 — Links curtos
- Link do médico agora é curto: `medup-eight.vercel.app/c/K7P3QX9M2D` (convite de 10 caracteres, vale 24 h, sem a chave do ambiente).
- Mensagem do WhatsApp mais curta: "Ana está no plantão MedUp. Atender: <link>".
- Médico que já tem acesso e recebe um convite novo vai direto para a chamada.
- Convites antigos (`?c=` longo) continuam funcionando até vencer.
- Banco: `medup_short_code` + `medup_invite` gera o código curto (migração 20261218193000).

## v0.5.0 — 18/12/2026 · Banco próprio e login por convite
- **Banco novo:** o MedUp saiu do Supabase do Katalogu e foi para o projeto `nukdhyvnotaxibfiflel` (conta conectada), com as mesmas tabelas `medup_*` e os mesmos dados de exemplo. Ambientes de teste antigos não vieram (dados fictícios).
- **Login de verdade para médico e gestão:** o link que o paciente manda leva só um **convite** de 24 h (`c=`), não a chave. O médico cria o acesso (nome, e-mail, senha de 8+ caracteres) ou entra com e-mail e senha. Senha com bcrypt no banco, sessão de 30 dias, bloqueio de 15 min após 5 senhas erradas, botão Sair.
- **Permissões por papel:** médico vê fila, agenda e prontuários, mas não recebe cadastro, pagamentos nem a conversa do paciente com o assistente, e só grava tabelas clínicas e de agenda. Gestão também edita vídeos.
- **Gestão > Médicos > Acessos com login:** lista quem entrou, convida médico ou gestão e remove o acesso na hora (derruba as sessões).
- **Limite de 240 gravações por minuto** por ambiente, além do limite de 3.000 linhas por tabela.
- Login próprio do MedUp (não o Auth do Supabase) para não se misturar com os usuários dos outros sistemas do mesmo projeto.

## v0.4.8 — 18/12/2026 · Credencial do vídeo no servidor e horário de Brasília
- **`/api/turn` (Vercel):** devolve os servidores do vídeo com credencial temporária da Metered (48 h, reemitida a cada 24 h, como a Metered recomenda). A chave secreta fica nas variáveis de ambiente `METERED_DOMAIN` e `METERED_SECRET_KEY`; a credencial fixa saiu do código. Aceita só pedidos do próprio site. O service worker nunca guarda `/api/`.
- **Horário de Brasília em tudo:** datas e horas (agenda, horários livres, lembretes, idade, mês dos limites) seguem America/Sao_Paulo, não o fuso do aparelho. Celular em Manaus ou em viagem vê as mesmas horas que o médico.
- Testes: `tests/api_turn.test.js` (rotação simulada) e fusos São Paulo × Manaus × Lisboa em `tests/auditoria.py`.

## v0.4.7 — 18/12/2026 · Auditoria completa (ver AUDITORIA.md)
- Chamadas abandonadas (30 min esperando ou 3 h em consulta) saem da fila do médico, da gestão e da posição dos outros pacientes; link antigo avisa que a chamada terminou.
- Gravação recusada pelo banco aparece na tela e a mudança é desfeita (antes sumia em silêncio).
- Título de documento escapado; selects da gestão com rótulo acessível; área de toque maior nos botões pequenos; tags de compartilhamento (og).
- Novo teste `tests/auditoria.py`.

## v0.4.6 — 18/12/2026 · Chamada estável em internet fraca (4G/5G de rua)
- **Qualidade adaptativa:** cada lado mede o próprio envio a cada 2 s (perda, atraso, banda) e desce ou sobe um degrau: 600 kbps → 350 kbps (menor) → 180 kbps (menor, 15 qps) → só áudio. Volta sozinho quando a internet melhora.
- **Áudio com prioridade** sobre o vídeo; vídeo prefere manter a fluidez a manter a nitidez (`maintain-framerate`, `contentHint = motion`), câmera em 24 qps.
- Aviso na tela: "Internet fraca: qualidade reduzida" / "só áudio por enquanto".
- Conexão instável por mais de 8 s: o médico refaz a ligação sozinho, sem esperar a queda total.
- Teste `cadastro_video.py` simula perda de pacotes e confere a descida, o modo só áudio e a volta do vídeo.

## v0.4.5 — 18/12/2026 · App se atualiza sozinho
- O app aberto no celular confere a versão publicada a cada 2 minutos e ao voltar para ele; se houver versão nova, recarrega sozinho na primeira hora segura (fora de chamada, sem folha aberta, sem campo em edição, fora do cadastro). Ninguém precisa fechar e abrir o app para pegar correções.

## v0.4.4 — 18/12/2026 · Servidor de retransmissão ligado
- Vídeo passa a usar o servidor de retransmissão (TURN) da Metered (`MEDUP_CONFIG.turn`): médico e paciente em redes diferentes (4G, 5G, outro Wi-Fi) se conectam.
- Conta Metered da NexusUp, plano grátis de 500 MB/mês (o de 20 GB pede cartão para liberar). Uso e credenciais no painel dashboard.metered.ca.

## v0.4.3 — 18/12/2026 · Vídeo entre redes diferentes e iPhone
- **Servidor de retransmissão (TURN) pronto para ligar:** `MEDUP_CONFIG.turnApi` busca as credenciais (Metered) e os dois lados passam a usar. Sem ele, aparelhos em redes diferentes (4G com NAT da operadora × Wi-Fi) muitas vezes não se conectam. Falta só a chave da conta grátis.
- Início do vídeo do médico protegido contra erro (antes travava em "Preparando câmera…" se o aparelho recusasse algo).
- Oferta de vídeo menor (`max-bundle` e corte de caminhos TCP se passar de 14 mil caracteres), para caber na coluna do banco em iPhone com muitas redes.
- Cada lado grava no banco o tipo de rede que ofereceu (`net`) e o aparelho (`dev`): dá para ver depois por que uma chamada não conectou.
- Mensagem clara quando o vídeo não passa entre as redes.
- Link aberto dentro do Instagram/Facebook ou em navegador sem vídeo: botão **Abrir no Safari** (iPhone) ou **Abrir no Chrome** (Android), já com a chamada.
- CSP libera `https://*.metered.live`.

## v0.4.2 — 18/12/2026 · Link do médico na tela, com WhatsApp e Copiar
- **O link volta a aparecer na tela de chamada**, num campo que dá para tocar, selecionar e copiar à mão.
- **Botão WhatsApp:** abre o WhatsApp já com a mensagem e o link; é só escolher o médico e enviar.
- **Botão Copiar link:** copia para colar onde quiser (com plano B para navegador sem a função de copiar).
- Depois de enviar, o link e os botões continuam na tela (antes sobrava só "Enviar de novo", que abria o compartilhamento do celular).
- Teste `cadastro_video.py` confere o link na tela, a abertura do WhatsApp e a cópia.

## v0.4.1 — 18/12/2026 · Link do médico abre direto na chamada
- **Link do médico com a chamada:** o botão agora gera `?w=…&v=medico&q=<chamada>`. O médico abre e cai numa tela de **chamada recebida** (nome, sintoma, Atender / Agora não), sem procurar o paciente na fila.
- **Celular:** o botão "Enviar link ao médico" abre o compartilhamento do aparelho (WhatsApp etc.); no computador, copia.
- **Sem simulação automática depois do link:** com o link enviado, a chamada espera o médico (antes virava atendimento simulado em 40 s e o médico entrava numa chamada já "atendida").
- **Recarregar não derruba a chamada:** médico e paciente voltam para a mesma chamada (o médico com 1 toque, por causa do som). Se o paciente recarregar, o médico manda nova oferta sozinho.
- **Reconexão automática:** se a conexão de vídeo falhar, o app do médico tenta de novo até 3 vezes.
- Aviso quando o link é aberto dentro do Instagram/Facebook (sem câmera): abrir no navegador.
- Teste `cadastro_video.py` agora usa o link copiado pelo paciente e recarrega os dois lados no meio da chamada.

## v0.4.0 — 15/12/2026 · Receituário com posologia da bula
- **Receita nova no app do médico:** busca por nome, marca ou sintoma; a apresentação certa já vem escolhida (gotas para criança, comprimido para adulto); a posologia da bula aparece na tela e preenche a dose sozinha.
- **Cálculo por peso** nas crianças (tabela de peso da dipirona, gotas/kg do paracetamol e ibuprofeno, mg/kg/dia da amoxicilina, cefalexina, azitromicina e prednisolona). Idade em anos ou meses (`8m`).
- **Conferência automática:** dose por vez e por dia contra o máximo da bula (exige confirmação do médico), dose usual por kg, contraindicação por idade/peso, remédio repetido, paciente que já usa o remédio, interação conferida (AINE + losartana) e alerta de dengue para anti-inflamatórios.
- Chips de frequência, "se necessário" com condição, duração (ou uso contínuo), orientação e **quantidade calculada** (comprimidos, frascos, caixas). Prévia exata do texto da receita.
- Vários medicamentos por receita, editar e remover; **antibiótico sai em receita separada** (2 vias, válida por 10 dias, RDC 471/2021). Medicamento fora da lista em texto livre.
- Bulário com 22 medicamentos (`app/js/bulas.js`), cada um com fonte e link para a bula completa na ANVISA.
- App do paciente: receita formatada por via de uso; lembretes criados dos itens estruturados (itens "se necessário" não viram alarme).
- Banco: coluna `items` em `medup_documents`.
- Correções: folha não repete a animação a cada toque; toque na lista não se perde quando o campo perde o foco; data inválida não aparece como "NaN".
- Teste novo `tests/receituario.py` (criança e adulto); testes antigos fecham o alarme de remédio quando ele toca no meio.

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
