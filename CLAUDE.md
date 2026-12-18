# MedUp — regras para trabalhar neste repositório

Responder sempre em **português**. O dono do projeto é o Jon (NexusUp Company).

## Contexto rápido
- Produto: telemedicina por assinatura (ver `docs/01-visao-geral.md`).
- Fase: **protótipo funcional** com dados fictícios. Não colocar dados de pacientes reais.
- Publicação: Vercel, projeto `medup` (https://medup-eight.vercel.app). Publicar e conferir sem pedir para o Jon rodar comandos.
- Banco: Supabase `nukdhyvnotaxibfiflel` (desde 18/12/2026; antes ficava no Katalogu). O projeto é **compartilhado** com outros sistemas do Jon (GLAM, oratória, Radix, peças, tráfego, Fluxo Zero): tudo do MedUp usa o prefixo `medup_` e nada fora dele pode ser tocado.

## Regras do código
- Site estático, sem build: HTML + CSS + JS em `app/`. Scripts clássicos que compartilham o escopo global, carregados na ordem do `index.html`.
- Estado do banco em `D` (coleções com o nome das chaves de `COL` em `js/base.js`). Estado da tela em `ui`.
- Gravar sempre com `put(tabela, linha)` e remover com `remove(tabela, id)`. Isso atualiza a tela na hora, envia ao banco em fila e sincroniza.
- IDs são UUID gerados no app (`newId()`).
- Toda ação de botão passa por `act()` em `js/main.js` (atributo `data-a`). Selects usam `data-a2` e `onChange()`.
- Textos que vêm do banco ou do usuário entram na tela sempre com `esc()`.
- Identidade visual própria do MedUp (v1, `docs/14-identidade-visual.md`): Azul Plantão `#1A4FF0`, Noite `#0B1533`, Areia `#F7F4EF`, Verde Online `#12B886`/Menta `#2EE6A6`, Alarme `#D93A40` (só alarme/192), fonte Plus Jakarta Sans servida em `app/fonts`. Logotipo "medup" minúsculo com "up" azul (`.wm`); símbolo = "+" que é balão com ponto online (`#mark`). Cartões principais com "canto do balão" (inferior esquerdo raio 6–8). Arquivos da marca em `app/brand/`, fontes de geração em `marca/`. Crédito "Desenvolvido por NexusUp Company — NexusUp.company" no rodapé.
- Ao mudar arquivos do app, subir a versão em `js/config.js` e o nome do cache em `sw.js`.
- Datas e horas sempre pelos helpers de `js/base.js` (`ymd`, `hm`, `ddmm`, `at`, `wday`, `ym`), que usam o horário de Brasília. Nunca `getHours()`/`getDay()` direto.
- Segredos só em variáveis de ambiente da Vercel (ex.: `METERED_SECRET_KEY`, lida em `api/turn.js`), nunca no código.

## Regras do banco
- Nunca mexer em tabelas ou funções sem o prefixo `medup_` (são de outros sistemas, alguns com dados reais).
- Nada de `delete`, `drop`, `truncate` ou `revoke` nas migrações do protótipo: remover = preencher `deleted_at` (exclusão lógica) ou `active = false`.
- RLS ligado em todas as tabelas `medup_*`, **sem políticas**. O app só acessa por funções:
  - dono do ambiente (chave no aparelho): `medup_state`, `medup_save`, `medup_invite`, `medup_member_remove`;
  - médico/gestão convidado (sessão): `medup_invite_info`, `medup_register`, `medup_login`, `medup_session_state`, `medup_session_save`, `medup_logout`.
  - Funções internas (`medup_payload`, `medup_write`, `medup_seed`, `medup_rows`, `medup_new_session`, `medup_session_member`) são *security invoker*: chamadas de fora, o RLS barra.
- Login do MedUp é próprio (bcrypt + sessões em `medup_sessions`), **não** o Auth do Supabase, para não misturar com usuários dos outros sistemas do projeto. A chave do ambiente nunca vai em link para outra pessoa: o link do médico leva convite (`c=`, 24 h).
- Limite de 240 gravações por minuto por ambiente (`medup_write`).
- Tabela nova: criar com `workspace_id` + índice, ligar RLS, incluir em `medup_payload`, nas listas de `medup_save`/`medup_session_save` (conforme o papel) e em `COL` no `js/base.js`.
- Cada mudança de banco vira um arquivo novo em `supabase/migrations/` com o mesmo SQL aplicado.

## Regras de saúde (não negociáveis)
- O assistente avisa que é virtual, não diagnostica, não muda dose e não decide tratamento (Resolução CFM nº 2.454/2026).
- Sinais de alarme levam ao 192 e ao plantão. Ideação suicida leva ao CVV 188 e ao 192.
- Nada de remédio é salvo sem o paciente confirmar.
- Vídeo do dia é educativo: sem marca de remédio, sem promessa de cura, revisado por médico.
- Nunca chamar o MedUp de "plano de saúde" (ver `docs/10-juridico-lgpd.md`).
- Bulário (`app/js/bulas.js`): só números escritos na bula vigente, sempre com `fonte`. A dose é decisão do médico; o app resume e confere (ver `docs/13-receituario.md`).

## Testar antes de publicar
```bash
cd app && python3 -m http.server 8790 &
python3 tests/fluxo_completo.py 1400 900 d   # computador
python3 tests/fluxo_completo.py 390 844 m    # celular
python3 tests/cadastro_video.py 1400 900 d   # cadastro + vídeo (dois navegadores)
python3 tests/cadastro_video.py 390 844 m
python3 tests/receituario.py 1400 900 d      # receituário (criança e adulto)
python3 tests/receituario.py 390 844 m
python3 tests/auditoria.py 1400 900 d      # regressão da auditoria (fila, gravação recusada, XSS, atualização)
python3 tests/auditoria.py 390 844 m
node tests/api_turn.test.js                  # rota /api/turn (credencial temporária do vídeo)
python3 tests/nativo.py                      # modo APK: alarmes do Android simulados (agendar, Tomei, adiar, teste)
```
O teste usa um banco simulado (`tests/mock_banco.py`) e falha se algum fluxo quebrar.

## Publicar
1. `git push` na branch `main` de `johnsousax/Med-Up`.
2. Vercel (time `team_DQIq9yASIWuY62n32iKiSj2J`, projeto `medup`): criar deployment de produção com `gitSource` `{type: "github", org: "johnsousax", repo: "Med-Up", ref: "main", sha: <commit>}`. O `vercel.json` já aponta a pasta `app/`.
3. Conferir que o deployment ficou `READY` com o alias `medup-eight.vercel.app` e abrir `/js/config.js` para ver a versão nova.

## App Android (APK)
- Casca Capacitor 8 em `mobile/` (versões fixas). Alarme de remédio nativo em `app/js/nativo.js`; toque em `mobile/android/app/src/main/res/raw/medup_toque.ogg` e `app/som/`. Ver `docs/15-app-android-alarme.md`.
- No APK o app roda em `https://localhost`: links públicos e `/api` usam `SITE` (nunca `location.origin`). `api/turn.js` aceita a origem `https://localhost` com CORS.
- Push no `main` com mudança em `app/` ou `mobile/` → GitHub Actions gera o APK no ramo `apk`. Copiar para `app/download/MedUp.apk` (não dispara outro build) e publicar: link **medup-eight.vercel.app/apk**.
- Chave de assinatura nunca no repositório (público).
