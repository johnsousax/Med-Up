# 10 · Jurídico, LGPD e segurança

Lista do que levar ao advogado, ao contador e ao consultor regulatório. **Não é aconselhamento jurídico.** Itens com 🔴 podem impedir o lançamento.

| | Item | O que fazer |
|---|---|---|
| 🔴 | **Enquadramento na ANS** | Parecer antes de vender. A ANS iniciou em abril/2026 a regulação de cartões de desconto e serviços parecidos (chamada pública e comitê interno, prorrogado em nov/2026) e encerrou o sandbox de planos só de consultas e exames. O STJ reconheceu a competência da ANS sobre esse mercado. |
| 🔴 | **Registro no CRM** | A Resolução CFM nº 2.314/2022 exige registro da empresa de telemedicina no CRM do estado da sede, com diretor técnico médico inscrito, sede e guarda de dados no Brasil. |
| 🔴 | **Termos e contrato de assinatura** | O que cada plano cobre, limites, cancelamento, 7 dias de arrependimento (CDC). Nunca "plano de saúde". |
| | Política de privacidade e encarregado (DPO) | Quem trata os dados, finalidade, prazo, como pedir cópia ou exclusão. |
| | Consentimento para teleconsulta | Aceite registrado antes do primeiro atendimento. |
| | Relatório de impacto (LGPD) | Dados de saúde são sensíveis. Mapear riscos e medidas. |
| | Contratos com fornecedores | Supabase, vídeo, IA, WhatsApp e pagamento como operadores de dados. |
| | Contrato dos médicos | PJ, remuneração, escala, sigilo, uso do app. |
| | **Prontuário** | Guarda mínima de 20 anos (Lei nº 13.787/2018), assinatura digital, acesso registrado. |
| | **Receita de controlados** | Só por plataforma integrada ao SNCR da Anvisa (RDC nº 1.000/2025). A implantação nacional do SNCR foi adiada para setembro/2026. |
| | **IA na medicina** | Resolução CFM nº 2.454/2026 (publicada em 27/02/2026, 180 dias para adequação): informar o paciente sempre que a IA for usada, não delegar à IA diagnóstico, prognóstico ou decisão terapêutica, registrar o uso em prontuário. |
| | **Software médico (Anvisa)** | Confirmar se o assistente se enquadra como software como dispositivo médico (RDC nº 657/2022) antes de ligar funções clínicas. Software só administrativo e financeiro fica fora. |
| | Publicidade | Anúncios e vídeos dentro das normas de publicidade médica (CFM) e de propaganda de medicamentos (Anvisa). |
| | Seguro de responsabilidade civil | Para a empresa e exigido dos médicos. |
| | Lojas de apps | Conta de desenvolvedor em nome da empresa. A Apple pede conta de organização para apps de saúde que prestam serviço; o Google pede a declaração de app de saúde. |

## Segurança técnica (versão real)
- Dados no Brasil (Supabase região São Paulo).
- RLS por usuário em todas as tabelas; login em duas etapas para médicos e gestão.
- Registro de acesso a prontuário; backup diário com restauração testada.
- Chaves de API só no servidor (funções). Nada de segredo no app.
- WhatsApp só pela API oficial (dados de saúde).
- Monitoramento de erros e alerta de falhas.

## Fontes
- Resolução CFM nº 2.314/2022 (telemedicina): https://sistemas.cfm.org.br/normas/arquivos/resolucoes/BR/2022/2314_2022.pdf
- CFM normatiza o uso da IA na medicina (Resolução nº 2.454/2026): https://portal.cfm.org.br/noticias/cfm-normatiza-uso-da-ia-na-medicina
- ANS inicia regulação de cartões de desconto (abr/2026): https://futurodasaude.com.br/?p=45637
- ANS prorroga comitê sobre cartões de desconto (nov/2026): https://cqcs.com.br/noticia/ans-prorroga-prazo-de-comite-interno-para-discutir-regulacao-de-cartoes-de-desconto/
- Anvisa: receituário eletrônico de controlados (RDC nº 1.000/2025): https://site.cff.org.br/noticia/Noticias-gerais/10/12/2025/anvisa-aprova-nova-rdc-que-regulamenta-o-receituario-eletronico-de-medicamentos-controlados
- Adiamento do SNCR para setembro/2026: https://portal.afya.com.br/saude/anvisa-adia-implementacao-nacional-de-receituarios-eletronicos-controlados
- Anvisa RDC nº 657/2022 (software médico): https://www.mattosfilho.com.br/?p=80835
- Asaas Pix Automático: https://docs.asaas.com/reference/pix-automatico
