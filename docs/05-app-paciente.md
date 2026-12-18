# 05 · App do paciente

Abas: **Início · Remédios · Agenda · Documentos · Perfil**.

## Telas e regras

| Tela | O que faz | Regras |
|---|---|---|
| Boas-vindas | **Criar minha conta** ou **Ver demonstração pronta (Marina)** | — |
| Cadastro (3 passos) | 1) nome, CPF, nascimento, celular, e-mail, CEP → endereço; 2) código por SMS; 3) aceites | CPF com dígito verificador e guardado só mascarado; titular com 18+; CEP pelo ViaCEP (se falhar, preenche à mão); SMS simulado (código aparece na tela); termos, privacidade e telemedicina obrigatórios, assistente e WhatsApp opcionais, com versão e data |
| Planos → Pagamento | Escolhe o plano e paga (Pix Automático, cartão ou boleto, simulados) | Botão de continuar fica fixo no rodapé. Frase "não é plano de saúde" sempre visível |
| Início | Médico de referência, Plantão 24h, próximo remédio, atalhos, próxima consulta, visita, **vídeo do dia** | Card de upgrade para o plano Casa quando não é Casa |
| Remédios | Doses de hoje com Tomei/Adiar/Pular, adesão de 7 dias, estoque, renovação, diário de saúde, acesso ao assistente | Ver `06-assistente-ia.md` |
| Plantão 24h | Triagem (quem, sintomas, desde quando) → fila → **videochamada** → resumo | Aviso de 192 no topo. O app pede câmera e microfone ao chamar. Quando o médico atende pelo app dele, o vídeo conecta direto entre os aparelhos. Sem médico em 40 s (60 s se ninguém disponível), o atendimento é simulado; "Simular agora" adianta |
| Resumo da consulta | Documentos emitidos, **criar lembretes desta receita**, avaliação de 1 a 5 | A avaliação vai para o prontuário e para o painel |
| Consultas | Médico de referência (incluso) e especialistas por especialidade | Plano Casa: 1 especialista incluso por mês. Outros: R$ 128 (referência) |
| Agendar | Para quem, dia, horário, valor | **Só aparecem horários livres da agenda que o médico configurou**, descontando consultas, folgas e plantões, com 30 min de antecedência mínima |
| Agenda | Consultas futuras com Confirmar presença e Cancelar; visitas | Cancelamento pelo app até 2h antes; vaga volta para a agenda do médico |
| Visita em casa | Endereço, dia, janela de 2h, motivo, contador de visitas do mês | Só no plano Casa. Acima do limite mensal, aviso de taxa extra |
| Acompanhar visita | Mapa ilustrativo, etapas (confirmada, a caminho, em atendimento, concluída) | O médico avança as etapas pelo app dele |
| Família | Titular e dependentes | Família e Casa: até 3 dependentes. Remover = exclusão lógica |
| Documentos | Receitas, atestados e exames, com QR e assinatura (simulada) | Receita permite criar lembretes |
| Perfil | Cadastro (CPF mascarado, celular verificado, endereço, aceites), plano, próxima cobrança, alterar plano, alertas no celular, cancelar assinatura | Cancelamento sem multa |
| Vídeos de saúde | Biblioteca e player | Sem link publicado, mostra "Em produção" |

## O que falta para a versão real
- SMS de verdade (Twilio, Zenvia ou Supabase Auth) e login por código; contato de emergência.
- Ficha de saúde completa (alergias, doenças, cirurgias).
- Texto final dos termos e da privacidade escrito pelo advogado (a tela de aceites já existe).
- Vídeo por provedor com servidor de retransmissão (TURN), gravação desligada, chat e envio de fotos.
- Pagamento real e nota fiscal (Asaas).
- Receita válida em farmácia (plataforma de prescrição).
- Notificações push no app nativo e WhatsApp oficial.
- Lista de espera por médico/especialidade.

## Videochamada de teste (v0.3)
- **Como funciona:** WebRTC ponto a ponto. O médico, ao tocar em Atender, cria a oferta e grava em `medup_rtc`. O app do paciente lê (a cada 1 s durante a chamada), responde e o vídeo passa direto entre os dois aparelhos. O banco só carrega a "apresentação" da chamada, nunca o vídeo.
- **Servidores STUN do Google** descobrem o caminho. Funciona no mesmo Wi-Fi e na maioria das redes de casa. Entre redes diferentes (4G/5G com NAT de operadora × Wi-Fi) a conexão direta costuma falhar: aparece "O vídeo não passou entre as duas redes". A solução é o servidor de retransmissão (TURN):
  - `turnApi` em `js/config.js`: endereço da Metered que devolve as credenciais (`https://<app>.metered.live/api/v1/turn/credentials?apiKey=…`; plano grátis com 20 GB/mês). O app busca sozinho e renova a cada hora. A CSP do `vercel.json` já libera `*.metered.live`.
  - ou `turn` fixo (`{ urls, username, credential }`).
  - Para produção, provedor de vídeo (Daily, LiveKit, Agora) com TURN próprio.
- **Diagnóstico:** a oferta e a resposta em `medup_rtc` guardam `net` (quantos caminhos host/srflx/relay cada lado ofereceu) e `dev` (navegador). Sem `relay` dos dois lados e com redes diferentes, a falha é de rede, não do app.
- **Link do médico:** `?w=<demonstração>&v=medico&q=<chamada>`. Abre a tela de chamada recebida no app do médico; o `q` sai da barra de endereço e fica guardado na aba (`sessionStorage`), assim recarregar volta para a chamada. O paciente também guarda a chamada na aba. Depois que o link é enviado, a chamada não vira simulação sozinha.
- **Reconexão:** cada resposta do paciente leva um id de sessão; se mudar (paciente recarregou), o médico gera nova oferta. Se a conexão falhar, o médico tenta de novo até 3 vezes.
- **Controles:** mudo e câmera (desligam as faixas, sem renegociar), reconectar (médico gera nova oferta e o paciente responde de novo), "Toque para ativar o som" quando o navegador bloqueia o áudio automático.
- **Privacidade:** nada é gravado. Ao encerrar, câmera e microfone são desligados nos dois lados.
