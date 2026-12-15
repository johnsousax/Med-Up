# 08 · Vídeo do dia

Um vídeo educativo curto por dia na tela inicial do paciente, sobre **remédios e rotina saudável**. A estrutura está pronta. Os vídeos entram quando forem produzidos.

## No app do paciente
- **Card "Vídeo do dia"** na tela inicial: tema, título, duração, revisor. Sem link publicado, mostra "Em produção · chega em breve".
- **Biblioteca** (tocar no card → "Ver todos os vídeos"): todos os temas em ordem de data, com "Assistir" ou "Em breve".
- **Player** vertical com legenda (quando o vídeo tiver `video_url`).
- Próximo passo: aviso opcional às 9h e o assistente indicar vídeos ligados aos remédios do paciente.

## No painel de gestão (aba "Vídeo do dia")
- Fila por data com tema, assunto, status e revisor.
- Mudar o status direto na tabela: **planejado → roteiro → em revisão médica → aprovado → publicado**. Ao ir para revisão, o médico de referência vira revisor.
- **Novo tema:** título, assunto, data e, se já existir, o link do vídeo (com link, entra como publicado).

## Fluxo de produção de cada vídeo
1. **Pauta do mês** com 30 temas, puxada das dúvidas mais comuns do assistente.
2. **Roteiro com IA**, em linguagem simples, de 60 a 90 segundos.
3. **Revisão e aprovação do médico responsável**: nome e CRM aparecem no vídeo.
4. **Narração** com a voz da Mayla (ElevenLabs) e **animação** no padrão NexusUp (motion em código).
5. **Envio** para Mux ou Cloudflare Stream e cadastro do link no painel, com data de publicação.

## Temas iniciais (já na fila de exemplo)
Como guardar remédios em casa · Esqueci de tomar o remédio: e agora? · Genérico, similar e de marca · Quanta água beber por dia · Caminhada de 20 minutos · Pressão alta: sinais que pedem atenção · Rotina para dormir melhor.

Assuntos: Uso de remédios · Rotina saudável · Doenças crônicas · Crianças e idosos.

## Regras de conteúdo
- É **educação, não propaganda**: sem nome comercial de remédio, sem promessa de cura.
- Sempre com fonte e com o nome e CRM do médico que revisou.
- Seguir as normas de publicidade médica do CFM e de propaganda de medicamentos da Anvisa.
- Frase fixa: "conteúdo educativo, não substitui consulta".

## Dados
Tabela `medup_videos`: `title`, `theme`, `duration_s`, `status`, `publish_date`, `video_url`, `reviewer`, `views`.
