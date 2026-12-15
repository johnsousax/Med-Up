# 11 · Roadmap e checklist

Legenda: ✅ pronto no protótipo · 🟡 parcial/simulado · ⏳ falta

## Por módulo

| Módulo | Protótipo v0.4 | Para a versão real |
|---|---|---|
| Banco de dados | ✅ 21 tabelas, RLS fechado, funções com chave, exclusão lógica | Projeto próprio em São Paulo, Auth e RLS por usuário |
| Sincronização entre aparelhos | ✅ a cada 3 s, fila offline | Supabase Realtime |
| Assinatura e pagamento | 🟡 fluxo completo, cobrança simulada | Asaas: cartão, Pix Automático, boleto, webhooks, nota fiscal, inadimplência |
| Cadastro | 🟡 dados, CPF validado e mascarado, CEP, SMS simulado, aceites com versão | SMS real, login, contato de emergência, ficha de saúde |
| Plantão 24h | 🟡 triagem, fila, aceite, **videochamada real ponto a ponto**, resumo, avaliação | Servidor TURN ou provedor de vídeo, chat, envio de foto |
| Prontuário | 🟡 notas por atendimento, histórico | SOAP, CID-10, anexos, assinatura, guarda de 20 anos |
| Receita e atestado | 🟡 receituário com posologia da bula (22 remédios), dose por peso, conferência, antibiótico separado; sem validade legal | Plataforma de prescrição ICP-Brasil, SNCR para controlados |
| Agenda do médico | ✅ 11 de 16 funções (ver `07-agenda-medico.md`) | Lista de espera, lembretes WhatsApp, feriados, Google Agenda, relatório |
| Agendamento do paciente | ✅ horários reais da agenda, confirmar, cancelar | Lembretes automáticos |
| Visita em casa | 🟡 pedido, limite mensal, etapas | Mapa real, rota, GPS, área por CEP |
| Assistente de remédios | ✅ horários, alarme, doses, adesão, estoque, receita → lembrete, diário, regras de segurança | Claude API, foto da receita, voz, push nativo |
| Vídeo do dia | ✅ estrutura, fila, status, player | Vídeos produzidos e hospedados, aviso diário |
| Família | ✅ dependentes, alerta ao cuidador (registro) | Acesso do cuidador e aviso por WhatsApp |
| Painel de gestão | ✅ visão geral, escala, médicos, vídeo do dia | Perfis, auditoria, financeiro, NPS |
| Apps nas lojas | ⏳ (hoje é PWA) | Expo, App Store e Play Store |
| Jurídico e LGPD | ⏳ | Ver `10-juridico-lgpd.md` |

## Checklist de lançamento
- [ ] Parecer jurídico sobre o enquadramento na ANS
- [ ] CNPJ com atividade médica
- [ ] Empresa registrada no CRM-MA com diretor técnico
- [ ] Termos de uso, contrato de assinatura e privacidade publicados
- [ ] Consentimento de teleconsulta e de uso de IA no cadastro
- [ ] Encarregado de dados (DPO) e relatório de impacto
- [ ] Contratos com os médicos e escala do primeiro mês
- [ ] Certificados digitais dos médicos funcionando
- [ ] Plataforma de receita digital integrada e testada
- [ ] Cobrança real testada (cartão, Pix Automático, boleto)
- [ ] Bloqueio e desbloqueio por pagamento funcionando
- [ ] Videochamada testada em 4G fraco
- [ ] Alarme de remédio testado com o celular bloqueado (iPhone e Android)
- [ ] Regras da IA aprovadas pelo diretor técnico
- [ ] Sinais de alarme levando ao 192 testados
- [ ] RLS revisado em todas as tabelas
- [ ] Login em duas etapas para médicos e gestão
- [ ] Backup diário com restauração testada
- [ ] Monitoramento de erros ligado
- [ ] Área de visita e taxa de deslocamento definidas
- [ ] Protocolos clínicos e de urgência escritos
- [ ] Atendimento ao cliente com horário e roteiro
- [ ] Apps aprovados nas lojas
- [ ] Teste fechado concluído sem erro grave
- [ ] Seguro de responsabilidade civil contratado

## Histórico
Ver `CHANGELOG.md` na raiz.
