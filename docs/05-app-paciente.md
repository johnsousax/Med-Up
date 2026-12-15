# 05 · App do paciente

Abas: **Início · Remédios · Agenda · Documentos · Perfil**.

## Telas e regras

| Tela | O que faz | Regras |
|---|---|---|
| Boas-vindas → Planos → Pagamento | Escolhe o plano e paga (Pix Automático, cartão ou boleto, simulados) | Botão de continuar fica fixo no rodapé. Frase "não é plano de saúde" sempre visível |
| Início | Médico de referência, Plantão 24h, próximo remédio, atalhos, próxima consulta, visita, **vídeo do dia** | Card de upgrade para o plano Casa quando não é Casa |
| Remédios | Doses de hoje com Tomei/Adiar/Pular, adesão de 7 dias, estoque, renovação, diário de saúde, acesso ao assistente | Ver `06-assistente-ia.md` |
| Plantão 24h | Triagem (quem, sintoma, desde quando) → fila → chamada → resumo | Aviso de 192 no topo. Sem médico aceitar, o médico de referência aceita sozinho em 7 s (demonstração) |
| Resumo da consulta | Documentos emitidos, **criar lembretes desta receita**, avaliação de 1 a 5 | A avaliação vai para o prontuário e para o painel |
| Consultas | Médico de referência (incluso) e especialistas por especialidade | Plano Casa: 1 especialista incluso por mês. Outros: R$ 128 (referência) |
| Agendar | Para quem, dia, horário, valor | **Só aparecem horários livres da agenda que o médico configurou**, descontando consultas, folgas e plantões, com 30 min de antecedência mínima |
| Agenda | Consultas futuras com Confirmar presença e Cancelar; visitas | Cancelamento pelo app até 2h antes; vaga volta para a agenda do médico |
| Visita em casa | Endereço, dia, janela de 2h, motivo, contador de visitas do mês | Só no plano Casa. Acima do limite mensal, aviso de taxa extra |
| Acompanhar visita | Mapa ilustrativo, etapas (confirmada, a caminho, em atendimento, concluída) | O médico avança as etapas pelo app dele |
| Família | Titular e dependentes | Família e Casa: até 3 dependentes. Remover = exclusão lógica |
| Documentos | Receitas, atestados e exames, com QR e assinatura (simulada) | Receita permite criar lembretes |
| Perfil | Plano, próxima cobrança, alterar plano, alertas no celular, cancelar assinatura | Cancelamento sem multa |
| Vídeos de saúde | Biblioteca e player | Sem link publicado, mostra "Em produção" |

## O que falta para a versão real
- Login por código no celular, CPF, endereço, contato de emergência.
- Ficha de saúde completa (alergias, doenças, cirurgias).
- Termos, privacidade e consentimentos com versão e data.
- Videochamada real, chat e envio de fotos.
- Pagamento real e nota fiscal (Asaas).
- Receita válida em farmácia (plataforma de prescrição).
- Notificações push no app nativo e WhatsApp oficial.
- Lista de espera por médico/especialidade.
