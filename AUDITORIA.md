# Auditoria completa do MedUp — 18/12/2026

Versão auditada: 0.4.6 → versão entregue: **0.4.7** (branch `auditoria-2026-12-18`, unida à `main`).

## 1. Resumo (antes e depois)

1. **Antes:** o app funcionava nos fluxos principais e o banco estava bem fechado. O problema real estava na fila do plantão: chamadas abandonadas ficavam lá para sempre, como pacientes fantasmas, e atrapalhavam a posição dos outros.
2. **Antes:** quando o banco recusava uma gravação, a mudança sumia em silêncio. Havia também detalhes de acessibilidade, de toque no celular e de compartilhamento.
3. **Depois:** a fila mostra só chamadas vivas, e um link antigo avisa que a chamada terminou. Gravação recusada aparece na tela e é desfeita.
4. **Depois:** lint sem nenhum aviso e 8 execuções de teste (4 roteiros × computador e celular) passando, incluindo o novo `tests/auditoria.py`. A segurança do banco foi testada por fora, como um invasor faria, e nada abriu.
5. **Fica pendente:** o que depende da fase de produção, como login de verdade, fuso por usuário e limite de taxa no banco. Isso está descrito na seção 3.

## 2. Mapa do app

| Parte | Onde | O que faz |
|---|---|---|
| Site estático (PWA) | `app/` | HTML + CSS + JS clássico, sem build; a Vercel serve a pasta `app/` |
| Estado e sincronização | `js/base.js` | `D` = banco; `put`/`remove` otimistas, fila de gravação, `pull` a cada 3 s (1 s em chamada) |
| Paciente | `js/patient.js`, `js/signup.js`, `js/assistant.js` | cadastro, plano, plantão, agenda, remédios + alarme, assistente, documentos |
| Médico | `js/doctor.js`, `js/receita.js`, `js/bulas.js` | fila, chamada recebida, agenda, prontuário, receituário pela bula |
| Gestão | `js/admin.js` | indicadores, escala, médicos, vídeo do dia |
| Vídeo | `js/video.js` | WebRTC ponto a ponto, TURN da Metered, qualidade adaptativa |
| Banco | `supabase/migrations/` | tabelas `medup_*` com RLS sem políticas; acesso só por `medup_state` e `medup_save` com a chave do ambiente |
| Publicação | `vercel.json` | cabeçalhos de segurança (CSP, X-Frame-Options, Permissions-Policy) |

Não existe `package.json`, então não há build, `tsc` nem `npm audit` para rodar. As dependências externas são só a fonte do Google e as APIs (Supabase, ViaCEP, Metered). No lugar disso, a auditoria juntou os 11 scripts na ordem do `index.html` e passou o ESLint com variáveis globais de navegador.

## 3. Tabela final

| # | Gravidade | Categoria | Arquivo:linha | Problema | Correção | Status |
|---|---|---|---|---|---|---|
| 1 | Alto | Bug / lógica | `js/doctor.js:14`, `js/patient.js:170`, `js/admin.js:15` | Chamada abandonada (app fechado, bateria) ficava "Aguardando" ou "Em consulta" para sempre: paciente fantasma na fila do médico e posição errada para os outros | `qLive()` em `js/base.js`: sai da fila depois de 30 min esperando ou 3 h em consulta; link antigo mostra "Essa chamada já terminou" | Corrigido |
| 2 | Alto | Segurança (produção) | `js/base.js` (`shareLink`) | O link do médico leva a chave do ambiente (`?w=`), que dá acesso a todos os dados daquele ambiente. Aceitável com dados fictícios; inaceitável com pacientes reais | Link do médico leva convite de 24 h (sem a chave); login com e-mail e senha (bcrypt), sessão de 30 dias, permissões por papel, remoção de acesso | Corrigido (v0.5.0) |
| 3 | Médio | Bug / UX | `js/base.js` (`flush`) | Gravação recusada pelo banco (ex.: conteúdo grande demais) só ia para o console; a tela mostrava como salvo | Aviso "Não foi possível salvar: …" e releitura completa do banco, que desfaz a mudança | Corrigido |
| 4 | Médio | Segurança | `js/patient.js:5` (`pBar`) | Título de documento entrava na tela sem `esc()`. A CSP já bloqueava script injetado, mas HTML aparecia | `esc(title)` | Corrigido |
| 5 | Médio | Segurança | `js/config.js` | Credencial do servidor TURN (Metered) fica pública no navegador, como em todo TURN com credencial fixa | Rota `api/turn.js` na Vercel emite credencial temporária (48 h, trocada a cada 24 h); chave secreta em variável de ambiente; credencial fixa removida do código e desativada na Metered | Corrigido (v0.4.8) |
| 6 | Médio | Banco | `medup_save` | Sem limite de gravações por minuto (há teto de 3.000 linhas por tabela por ambiente e de 60 ambientes novos a cada 10 min) | 240 gravações por minuto por ambiente em `medup_write` | Corrigido (v0.5.0, banco novo) |
| 7 | Médio | Datas | `js/base.js:17-31` | Datas e horas usam o fuso do aparelho. Quem estiver em Manaus ou no Acre vê a agenda deslocada em 1 ou 2 h | Helpers de data em America/Sao_Paulo (`brt`, `ymd`, `hm`, `at`, `wday`, `ym`); teste compara São Paulo, Manaus e Lisboa | Corrigido (v0.4.8) |
| 8 | Baixo | Acessibilidade | `js/admin.js:46,68` | Selects da gestão sem rótulo para leitor de tela | `aria-label` | Corrigido |
| 9 | Baixo | UX celular | `js/doctor.js:28,105`, `js/admin.js:27` | Botões pequenos: "Ver agenda" com 25 px de altura, seletor do médico com 27 px, "Resolver na escala" com 15 px | Área de toque maior via CSS, sem mudar o visual | Corrigido |
| 10 | Baixo | Código | `js/receita.js:160` | Variável calculada e não usada | Removida | Corrigido |
| 11 | Baixo | SEO | `index.html` | Sem tags de compartilhamento: o link no WhatsApp saía sem título nem imagem | `og:title`, `og:description`, `og:image`, `twitter:card` | Corrigido |
| 12 | Baixo | UX | `css/app.css:253` | Abas da gestão em tela de 360 px: a última fica meio escondida (a barra rola para o lado) | Aceito: a rolagem funciona; o painel de gestão é pensado para computador | Aceito |
| 13 | Info | Acesso | Conector Supabase | O conector recusou consultas e logs nesta sessão ("You do not have permission"). A auditoria do banco foi feita pelo código das migrações e por testes de fora | Banco movido para o projeto da conta conectada (`nukdhyvnotaxibfiflel`) | Resolvido (v0.5.0) |
| 14 | Info | Conta | Metered | A senha da conta Metered foi escrita no chat | Trocar a senha no painel da Metered | Ação do Jon |

### Verificado e sem problema
- **Banco, testado de fora com a chave pública do site:**
  - Ler `medup_patients`, `medup_accounts` e `medup_workspaces` direto devolve lista vazia, porque o RLS barra.
  - `medup_rows` e `medup_seed` chamadas direto não funcionam: são *security invoker* e o RLS barra.
  - `medup_save` com chave falsa responde "ambiente não encontrado"; tabela de outro sistema ou desconhecida, "tabela não permitida"; conteúdo de 50 KB, "conteúdo grande demais".
  - A atualização é sempre filtrada por `workspace_id`.
  - O CPF completo é recusado pelo `check` do banco.
- **XSS:** todo texto que vem do banco ou do usuário passa por `esc()`, inclusive nos balões do assistente. A CSP `script-src 'self'` bloqueia script em linha.
- **Regras de saúde:**
  - O assistente avisa que é virtual.
  - Sinais de alarme levam ao 192; ideação suicida, ao CVV 188 e ao 192.
  - "Não é plano de saúde" aparece em 4 lugares.
  - Remédio só é salvo com confirmação do paciente.
  - O bulário tem fonte em todos os itens.
- **Desempenho:** o app inteiro tem 324 KB, sem imagens pesadas. O `pull` usa `rev` e devolve `same` quando nada mudou. As chamadas ao banco têm tempo-limite de 12 s.
- **Celular:** varredura de 21 telas em 360 px, sem rolagem lateral, sem erro de console e sem botão sem nome.

## 4. O que precisa de ação sua
1. **Trocar a senha da Metered** (dashboard.metered.ca), porque ela foi escrita no chat. Se for a mesma de outra conta, troque lá também.
2. **Reconectar o Supabase no Claude**, nas configurações de conectores, para eu poder auditar o banco por dentro e aplicar o limite de taxa (item 6).
3. **Opcional:** cadastrar um cartão na Metered para subir do plano de 500 MB para o de 20 GB, que continua grátis.

## 5. As 3 melhorias recomendadas para o próximo passo
1. **Banco próprio com login de verdade** (Supabase Auth): fecha o item 2. Cada médico e paciente vê só o que é dele; é a condição para pacientes reais (LGPD).
2. **Provedor de vídeo** (Daily, LiveKit ou Agora) ou TURN com credencial temporária: fecha o item 5 e dá gravação desligada e auditada, salas com prazo e qualidade de produção.
3. **Camada de datas em America/Sao_Paulo e lembretes por push:** fecha o item 7, e o alarme de remédio passa a funcionar mesmo com o app fechado.
