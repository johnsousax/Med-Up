# MedUp

Telemedicina por assinatura: médico de referência, plantão 24h por vídeo, especialistas, visita médica em casa e um assistente que cuida dos remédios na hora certa.

> **Fase atual: protótipo funcional (v0.2, dez/2026).** Tudo grava em banco de dados de verdade, mas os dados são fictícios. Ainda não atende pacientes reais. Vídeo, pagamento, receita e IA ainda são simulados.

**No ar:** https://medup-eight.vercel.app

---

- Auditoria de 18/12/2026: [AUDITORIA.md](AUDITORIA.md)

## O que já funciona

| Área | O que dá para fazer |
|---|---|
| **Cadastro** | Criar conta com CPF validado (guardado só mascarado), endereço pelo CEP, código por SMS (simulado) e aceites de termos, privacidade e telemedicina |
| **Videochamada** | Paciente e médico se veem e se ouvem de verdade, cada um no seu aparelho (WebRTC), com mudo, câmera e reconectar |
| **App do paciente** | Assinar plano (Essencial R$ 149,90 · Família R$ 299,90 · Casa R$ 499,90), plantão 24h com triagem e videochamada, receita e atestado, agendar com o médico de referência ou especialista (horários reais da agenda do médico), confirmar e cancelar consulta, visita em casa com acompanhamento, família e dependentes, documentos |
| **Assistente de remédios** | Horários do dia, alarme na hora (som + notificação do navegador), "Tomei / Adiar 15 min / Pular", adesão dos últimos 7 dias, estoque com aviso de renovação, lembretes criados a partir da receita, diário de pressão, glicemia e peso, conversa com regras de segurança (192, CVV 188, nada de diagnóstico) |
| **Vídeo do dia** | Card na tela inicial, biblioteca por tema e player. A estrutura e a fila estão prontas. Os vídeos entram depois |
| **App do médico** | Fila do plantão em tempo real, atendimento com prontuário, remédios e adesão do paciente, **receituário com posologia da bula** (busca, dose por peso, conferência de dose máxima, antibiótico em receita separada) e atestado, **agenda completa** (dia, semana, horários semanais, folgas, plantões, pedir e assumir troca), pacientes, visitas e ganhos |
| **Painel de gestão** | Assinantes e MRR, plantão ao vivo, **escala do plantão** com turnos abertos, cadastro e validação de médicos, **fila do vídeo do dia** |
| **Sincronização** | Paciente no celular e médico no computador veem as mesmas mudanças em até 3 segundos, com o link da demonstração (`?w=…`) |

## Como abrir a demonstração

1. Abra https://medup-eight.vercel.app
2. Siga o roteiro da barra lateral (ou `docs/12-como-testar.md`).
3. Para mostrar em dois aparelhos, toque em **Copiar link desta demonstração** e abra o link no outro aparelho.
4. **Reiniciar demonstração** cria um ambiente novo e limpo.

## Estrutura do repositório

```
app/                      site estático (PWA) publicado na Vercel
  index.html              casca, ícones SVG e ordem dos scripts
  css/app.css             estilo (identidade azul #1F5BFF, fonte Geist)
  js/config.js            URL e chave pública do Supabase
  js/base.js              utilitários, banco (Supabase RPC), regras de negócio
  js/assistant.js         assistente de remédios (regras e leitura de receita)
  js/patient.js           telas do paciente
  js/doctor.js            telas do médico (inclui a agenda)
  js/admin.js             painel de gestão
  js/main.js              render, sincronização, alarme e todas as ações
  sw.js                   service worker (cache só do site)
supabase/migrations/      SQL aplicado no banco (tabelas medup_* e funções)
docs/                     documentação do produto e do sistema
tests/                    teste automático de ponta a ponta (Playwright + banco simulado)
vercel.json               configuração de publicação
CLAUDE.md                 regras para as próximas atualizações com o Claude Code
```

## Rodar no computador

```bash
cd app && python3 -m http.server 8080
# abrir http://localhost:8080
```

Não há build. Os arquivos em `app/` são publicados como estão.

## Banco de dados (provisório)

Por enquanto o MedUp usa o **Supabase do Katalogu**, em tabelas separadas com prefixo `medup_`. Nada do Katalogu é tocado. Detalhes em `docs/04-banco-de-dados.md`, incluindo como migrar para um projeto próprio em São Paulo antes do lançamento.

## Documentação

| Arquivo | Conteúdo |
|---|---|
| [01 · Visão geral](docs/01-visao-geral.md) | Produto, planos, público, o que é e o que não é |
| [02 · Plano de lançamento](docs/02-plano-de-lancamento.md) | Decisões, fases, contas, operação, custos |
| [03 · Arquitetura](docs/03-arquitetura.md) | Como o protótipo funciona e a arquitetura final |
| [04 · Banco de dados](docs/04-banco-de-dados.md) | Tabelas, funções, segurança, migração |
| [05 · App do paciente](docs/05-app-paciente.md) | Telas, regras e o que falta |
| [06 · Assistente de IA](docs/06-assistente-ia.md) | Remédios, conversa, segurança e a troca para IA real |
| [07 · Agenda do médico](docs/07-agenda-medico.md) | As 16 funções da agenda |
| [08 · Vídeo do dia](docs/08-video-do-dia.md) | Estrutura, produção e regras |
| [09 · Painel de gestão](docs/09-painel-gestao.md) | Indicadores, escala, médicos, conteúdo |
| [10 · Jurídico e LGPD](docs/10-juridico-lgpd.md) | Regras do CFM, ANS, Anvisa e LGPD |
| [11 · Roadmap e checklist](docs/11-roadmap-checklist.md) | O que está pronto e o que falta, por fase |
| [12 · Como testar](docs/12-como-testar.md) | Roteiro de demonstração e teste automático |
| [13 · Receituário](docs/13-receituario.md) | Receita com posologia da bula, conferência de dose e bulário |

---

Desenvolvido por **NexusUp Company** · NexusUp.company
