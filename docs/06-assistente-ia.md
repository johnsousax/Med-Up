# 06 · Assistente do paciente (remédios e dúvidas)

O assistente é o que faz o paciente abrir o app todo dia. Ele **organiza, lembra e encaminha**. Diagnóstico, dose e tratamento continuam sendo do médico.

## O que já funciona no protótipo

| Função | Como funciona |
|---|---|
| **Montar horários** | Digitando (“adicionar Vitamina D 2000 UI às 9h”), pelo formulário ou **a partir da receita** do app. O texto vira nome, dose e horários (`parseMedLine`). Nada é salvo sem o paciente conferir e tocar em Salvar |
| **Receita do MedUp** | Ao fim da consulta, “Criar lembretes desta receita” lê cada linha com dose e preenche o formulário, um remédio por vez |
| **Alarme** | No horário, abre a folha “Hora do remédio” com som; se o paciente autorizou, notificação do navegador. Sem resposta, a dose fica “Agora” por 90 min |
| **Tomei / Adiar / Pular** | Cada dose vira um registro (`medup_dose_logs`). Adiar lembra de novo em 15 min. Tomei baixa o estoque |
| **Cuidador** | Nos planos Família e Casa, pular uma dose gera aviso ao cuidador (no protótipo, registro na atividade) |
| **Adesão** | % de doses tomadas nos últimos 7 dias. O médico vê no atendimento e na lista de pacientes |
| **Estoque** | Mostra quantos dias o remédio ainda dura. Com 5 dias ou menos, botão “Renovar receita” marca consulta com o médico de referência |
| **Diário de saúde** | “Anota pressão 12 por 8”, glicemia, peso. Aparece para o médico |
| **Dúvidas** | Para que serve (lista curta de remédios comuns, com remissão ao Bulário da Anvisa), o que fazer se esquecer, próximo horário, estoque, plano, documentos, consultas, visita |
| **Testar alarme** | Botão na aba Remédios para demonstrar o alarme a qualquer hora |

## Regras de segurança (estão no código, `js/assistant.js`)
1. Avisa sempre que é **assistente virtual** e que em emergência é 192.
2. **Não dá diagnóstico, prognóstico nem decisão de tratamento**, e não muda, dobra ou suspende dose. A Resolução CFM nº 2.454/2026 dá ao paciente o direito de saber quando a IA é usada e proíbe delegar à IA a comunicação de diagnóstico, prognóstico ou decisão terapêutica.
3. **Sinais de alarme** (dor no peito, falta de ar, desmaio, convulsão, sinais de AVC, sangramento forte, intoxicação) → orienta 192 e oferece o plantão.
4. **Ideação suicida** → CVV 188 (24h, gratuito) e 192, oferece o plantão.
5. **Interações e bebida** → não avalia; encaminha ao plantão ou farmacêutico.
6. **Pressão ≥ 180/120, glicemia < 70 ou > 300** → registra e orienta procurar o plantão (ou 192 com sintomas).
7. Nada de remédio novo sugerido. Nada é salvo sem confirmação.

## Intenções reconhecidas (versão de demonstração)
emergência · ideação suicida · pressão · glicemia · peso · esqueci a dose · interação/bebida · mudar/parar remédio ou reação · importar da receita · adicionar remédio · para que serve · adesão · estoque · lista · próximo horário · visita · plano/pagamento · documentos · consulta · saudação · ajuda (padrão).

## Como vira IA de verdade (Fase 2)
1. **Função no servidor** (Supabase Edge Function `assistente`) que recebe a mensagem e chama a **Claude API**. A chave fica só no servidor.
2. As regras acima continuam **antes** do modelo: emergência, suicídio e alarmes clínicos são decididos por regra, não pela IA.
3. O modelo recebe só o necessário: remédios, horários, adesão e últimos registros do diário do próprio paciente.
4. **Ferramentas** que o modelo pode pedir, todas com confirmação do paciente: `listar_remedios`, `proximas_doses`, `preparar_lembrete` (abre o formulário preenchido), `registrar_dose`, `anotar_diario`, `abrir_agendamento`, `chamar_plantao`.
5. **Foto da receita ou da caixa:** a imagem vai para a função, que extrai os campos e devolve o formulário para conferência.
6. **Auditoria:** conversas guardadas em `medup_ai_messages`; o diretor técnico aprova o texto de sistema e revisa amostras todo mês; uso de IA de apoio registrado no prontuário.
7. **Consentimento LGPD próprio** para o assistente. Dados não usados para treinar modelos.
8. **Anvisa:** lembrete e organização ficam do lado seguro. Antes de ligar funções que interpretam dados clínicos (interações, alertas de pressão automáticos), confirmar com consultor regulatório se vira software como dispositivo médico (RDC nº 657/2022).

## Voz (acessibilidade)
Ler o lembrete em voz alta e aceitar perguntas faladas para quem enxerga ou lê com dificuldade. Previsto com ElevenLabs no app nativo.
