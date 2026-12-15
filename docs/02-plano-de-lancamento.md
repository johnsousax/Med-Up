# 02 · Plano de lançamento

Resumo: **o MedUp fica pronto para vender em cerca de 18 semanas, em 4 fases, com um teste fechado com 30 a 50 famílias antes de abrir ao público.** O protótipo prova os fluxos. Falta o motor de verdade (login, cobrança, vídeo, prontuário, receita válida, IA) e a base legal.

## 1. Quatro decisões que definem o projeto

| Decisão | Por que importa | Recomendação |
|---|---|---|
| **Formato jurídico** | A ANS começou em abril/2026 a regular cartões de desconto e assinaturas de saúde, encerrou o sandbox de planos só de consultas e exames, e prorrogou em nov/2026 o comitê que estuda o tema. O STJ reconheceu que a ANS pode fiscalizar esse mercado. | Parecer de advogado de saúde suplementar **antes da primeira venda**. Vender como serviço médico da própria empresa, sem prometer exame, hospital ou rede de terceiros, sem usar "plano de saúde", com limites claros por plano. |
| **Empresa médica** | Pela Resolução CFM nº 2.314/2022: sede e dados no Brasil, registro no CRM do estado e diretor técnico médico inscrito nesse CRM. | CNPJ com atividade médica, registro de pessoa jurídica no CRM-MA, médico sócio como diretor técnico. |
| **Cobertura do plantão 24h** | 168 horas por semana. Ter sempre 1 médico online exige de 5 a 7 médicos em escala. | Começar híbrido: time próprio das 7h às 23h e no médico de referência, parceiro de pronto-atendimento virtual (white label) na madrugada. |
| **Área da visita em casa** | Item mais caro de operar (tempo, deslocamento, kit, segurança). | Lista de bairros/CEPs de São Luís, janela de 2 horas, limite por mês no plano Casa, taxa fora da área. |

## 2. Fases

| Fase | Semanas | Entrega | Pronto quando |
|---|---|---|---|
| 0 · Base | 1–3 | Decisões, empresa, CRM, contas, banco próprio, projeto do app nativo, termos em rascunho | Banco criado, contas abertas, telas aprovadas |
| 1 · MVP vendável | 3–10 | Login, ficha, dependentes, assinatura real (Asaas), plantão com vídeo, prontuário, receita e atestado válidos, app do médico com escala e agenda do dia, painel básico, assistente v1 (alarmes) | Paciente de teste assina, é atendido, recebe receita válida e é lembrado do remédio |
| 2 · Cuidado completo | 10–14 | Médico de referência e agenda completa, especialistas, visita em casa com rota e GPS, família e cuidador, assistente v2 com IA, WhatsApp oficial | Os três planos funcionam de ponta a ponta |
| 3 · Engajamento e lojas | 14–17 | Vídeo do dia, diário de saúde, relatórios, NPS, envio às lojas | Apps aprovados na App Store e na Play Store |
| Teste fechado | 16–18 | 30–50 famílias e equipe médica real | Duas semanas sem erro grave e fila dentro da meta |
| Lançamento | 18+ | Lojas, site, tráfego pago em São Luís (NexusUp) | — |

O prazo depende do registro no CRM e da aprovação das lojas.

## 3. O que este protótipo já adianta
O protótipo funcional (v0.2) já tem, com dados fictícios: banco de dados com 19 tabelas, agenda completa do médico, assistente de remédios com alarme, vídeo do dia (estrutura), escala do plantão, validação de médicos e sincronização entre aparelhos. Ver `11-roadmap-checklist.md` para o status item a item.

## 4. Tecnologia final (resumo)

| Peça | Ferramenta |
|---|---|
| Apps do paciente e do médico | React Native com Expo (alarme local confiável, câmera, vídeo em segundo plano) |
| Painel e site | Next.js na Vercel |
| Banco, login, arquivos | Supabase próprio, região São Paulo |
| Videochamada | SDK de vídeo (Daily, LiveKit ou Agora) |
| Cobrança | Asaas (cartão, Pix Automático, boleto, nota fiscal) |
| Receita, atestado, exames | Plataforma de prescrição integrada, assinatura ICP-Brasil; controlados via SNCR (Anvisa) |
| WhatsApp | API oficial da Meta |
| Assistente | Claude API (Anthropic) por função no servidor |
| Voz | ElevenLabs |
| Vídeo do dia | Mux ou Cloudflare Stream |
| E-mail | Resend |
| Mapa | Google Maps Platform |
| Erros | Sentry |

Detalhes em `03-arquitetura.md`.

## 5. Operação
- **Diretor técnico e protocolos:** 20 queixas mais comuns, protocolo de urgência (192/pronto-socorro), regras de encaminhamento.
- **Escala e prazos:** escala mensal publicada com 15 dias de antecedência; plantão atende em até 15 min; médico de referência responde mensagens em até 24h úteis.
- **Visitas:** transporte, kit, segurança, janela de 2h, plano B para atraso.
- **Atendimento ao cliente:** WhatsApp oficial e chat no app, roteiro para cobrança, cancelamento e reclamação, protocolo em todo atendimento.
- **Qualidade:** treino dos médicos no app, auditoria mensal de prontuários e de conversas do assistente, reunião mensal com indicadores.
- **Contingência:** se o vídeo cai, o médico liga; se o app cai, página de status e WhatsApp; backup diário com restauração testada.

## 6. Contas a abrir (valores de referência, conferir na contratação)

| Conta | Custo de referência |
|---|---|
| Apple Developer (em nome da empresa) | US$ 99/ano |
| Google Play Console (organização) | US$ 25 uma vez |
| Supabase Pro | a partir de US$ 25/mês + uso |
| Vercel Pro | US$ 20/mês por pessoa |
| Asaas | tarifa por cobrança |
| Vídeo (Daily/LiveKit/Agora) | por minuto, com faixa gratuita |
| Plataforma de prescrição | conforme a escolhida |
| Certificados digitais (e-CNPJ e médicos) | anual por certificado |
| WhatsApp API oficial | por mensagem, conforme categoria |
| Claude API | por uso |
| ElevenLabs | plano mensal (já usado pela NexusUp) |
| Mux ou Cloudflare Stream | por minuto |
| Domínio .com.br | cerca de R$ 40/ano |
| Sentry | gratuito no começo |

## 7. Próximos passos
1. Mostrar este plano e o protótipo ao médico sócio e fechar as quatro decisões.
2. Conversar com advogado de direito médico e saúde suplementar.
3. Abrir ou ajustar o CNPJ e iniciar o registro no CRM-MA.
4. Abrir as contas da Apple (pede D-U-N-S) e do Google em nome da empresa.
5. Começar a Fase 0 técnica: projeto Supabase próprio em São Paulo e app nativo a partir das telas do protótipo.
