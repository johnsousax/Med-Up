# 03 · Arquitetura

## Protótipo atual (v0.3)

```
Navegador (PWA)                      Supabase do Katalogu (provisório)
┌──────────────────────────┐         ┌───────────────────────────────────┐
│ app/index.html           │  HTTPS  │ medup_state(chave, rev)  → leitura │
│ js/main.js  render/ações ├────────►│ medup_save(chave, tabela, linha)   │
│ js/base.js  put/pull     │◄────────┤ 21 tabelas medup_* com RLS fechado │
│ cache local (localStorage)│        └───────────────────────────────────┘
└──────────────────────────┘
```

- **Sem build.** Arquivos estáticos em `app/`, publicados na Vercel.
- **Leitura:** `pull()` chama `medup_state` a cada 3 s (só quando a aba está visível). O servidor devolve `{same: true}` se nada mudou (campo `rev`), então o tráfego é mínimo.
- **Escrita otimista:** `put()` muda a tela na hora, guarda no cache local e envia em fila para `medup_save`. Se a internet cair, a fila espera e tenta de novo a cada 4 s.
- **Ambiente de demonstração:** cada aparelho cria uma chave (UUID) guardada no navegador. O link com `?w=CHAVE` abre o mesmo ambiente em outro aparelho. "Reiniciar demonstração" cria outra chave.
- **Tempo real:** paciente e médico veem as mudanças do outro em até 3 s. Avisos entre aparelhos (toasts) usam o campo `notif` do ambiente.
- **Alarme de remédio:** verificação a cada 15 s. Toca som (Web Audio), abre a folha "Hora do remédio" e, se autorizado, mostra notificação do navegador.
- **Videochamada:** WebRTC ponto a ponto entre os aparelhos; oferta e resposta passam pela tabela `medup_rtc`. Durante a chamada o app lê o banco a cada 1 s e `rtcTick()` liga as pontas. O `render()` preserva os elementos `<video>` para a imagem não piscar.
- **Leitura atrasada:** se houve gravação local enquanto uma leitura estava a caminho, a leitura é descartada e repetida (contador `NET.wseq`).
- **Service worker:** guarda só os arquivos do site. O banco nunca é cacheado.

### Arquivos
| Arquivo | Papel |
|---|---|
| `js/config.js` | URL e chave publicável do Supabase, intervalo de sincronização, versão |
| `js/base.js` | Utilitários (datas, moeda, `esc`), banco (`rpc`, `pull`, `put`, `remove`, `flush`), regras (agenda livre, doses, adesão, estoque, limites do plano) |
| `js/assistant.js` | Assistente: leitura de receita (`parseMedLine`, `medsFromDoc`), regras de resposta (`assist`), tela de conversa |
| `js/patient.js` | Telas do paciente e folhas (dependente, diário, cancelamento, alarme) |
| `js/doctor.js` | Telas do médico e agenda (dia, semana, horários, plantões) |
| `js/admin.js` | Painel de gestão (visão geral, escala, médicos, vídeo do dia) |
| `js/bulas.js` | Bulário do receituário: apresentações, posologia resumida da bula, limites e `calc()` por medicamento |
| `js/receita.js` | Receituário do médico: busca, formulário, conferência de dose, prévia, emissão; receita formatada do paciente |
| `js/signup.js` | Cadastro do paciente: máscaras, CPF, CEP (ViaCEP), código SMS simulado, aceites, `signupAct()` |
| `js/video.js` | Videochamada WebRTC: câmera, oferta/resposta, `rtcTick()`, status e controles |
| `js/main.js` | Estado da tela `ui`, `render`, sincronização, alarme e `act()` com todas as ações |

## Arquitetura final (para o lançamento)

```
App paciente (Expo) ─┐                         ┌─ Asaas (cobrança, webhooks)
App médico (Expo) ───┼─► Supabase São Paulo ◄──┼─ Plataforma de prescrição (ICP-Brasil / SNCR)
Painel (Next.js) ────┘   Auth · Postgres · RLS  ├─ SDK de vídeo (salas por consulta)
                         Storage · Realtime     ├─ WhatsApp API oficial
                         Edge Functions ────────┼─ Claude API (assistente)
                                                ├─ Mux/Cloudflare (vídeo do dia)
                                                └─ Resend, Google Maps, Sentry
```

Mudanças em relação ao protótipo:
1. **Login de verdade** (Supabase Auth, código por SMS/WhatsApp) no lugar da chave de demonstração. As políticas de RLS passam a ser por usuário: paciente vê só a família dele, médico vê só quem atende, gestão vê tudo com registro de acesso.
2. **Projeto Supabase próprio na região São Paulo**, separado do Katalogu.
3. **Apps nativos** com notificação local para o alarme de remédio.
4. **Funções no servidor** para tudo que envolve segredo: webhooks do Asaas, emissão de documento, IA, envio de WhatsApp.
5. **Auditoria:** tabela de acessos ao prontuário, guarda de 20 anos.

## Desempenho e limites do protótipo
- Estado completo do ambiente: cerca de 30 KB. Leituras sem mudança: menos de 100 bytes.
- Limite de 3.000 linhas por tabela por ambiente e de 60 ambientes novos a cada 10 minutos (proteção contra abuso).
