# MedUp — identidade visual

**Seu médico, a qualquer hora.**

O MedUp é telemedicina por assinatura: um médico de referência que conhece você, plantão 24h por vídeo, especialistas, visita em casa e um assistente que lembra os remédios. A marca precisa passar duas coisas ao mesmo tempo: **confiança de médico de verdade** e **proximidade de conversa**. Nada de hospital frio, nada de app de aposta. O tom é o de um médico de família que atende pelo celular.

> Produto da NexusUp Company. Crédito no rodapé: “Desenvolvido por NexusUp Company — NexusUp.company”.

---

## 1. Conceito: o “+” que conversa

O símbolo junta três ideias numa forma só:

| Parte | O que diz |
| --- | --- |
| **O “+”** | Saúde e cuidado, sem usar a cruz vermelha (emblema protegido pelas Convenções de Genebra) |
| **A ponta de balão** no canto inferior esquerdo | A consulta é uma **conversa**: vídeo, chat, assistente |
| **O ponto verde** no canto superior direito | O sinal de **“online”**: tem médico disponível agora. Fica no alto, à direita, o lado do “up” |

Lido de uma vez: *saúde que conversa com você, e tem alguém do outro lado agora.* O ponto verde é o único elemento que muda de cor por contexto (Verde Online no claro, Menta no escuro). Ele é a assinatura da marca e aparece sozinho como indicador de “disponível” na interface.

## 2. Logotipo

- **Assinatura principal (horizontal):** símbolo + palavra **medup** em minúsculas, Plus Jakarta Sans ExtraBold, entreletra −3,5%. “med” em Noite, **“up”** em Azul Plantão. Minúsculas porque o MedUp fala de perto, sem pose.
- **Vertical:** símbolo em cima, palavra embaixo, para formatos quadrados.
- **Símbolo sozinho:** avatar, favicon, carimbo em receita.
- **Ícone do app:** símbolo branco sobre o quadrado Azul Plantão, ponto em Menta.

**Construção.** Os braços do “+” têm 36 de largura num quadro de 120 (proporção 3:10). Os cantos externos têm raio 11,5 e os internos 7. Na assinatura, a altura dos braços é igual à altura do “d”, e a base do braço de baixo fica na linha de base do texto.

**Área de proteção.** Em volta da assinatura, deixe livre a largura de um braço do “+” (≈ 30% da altura do símbolo).

**Tamanho mínimo.** Assinatura horizontal: 96 px (ou 24 mm) de largura. Símbolo: 16 px. Abaixo de 24 px o ponto verde pode ser omitido no favicon.

**Versões:** colorida sobre Areia ou branco; branca (com “up” em Azul Claro e ponto Menta) sobre Noite ou Azul Plantão; monocromática Noite e monocromática branca para carimbo, impressão em 1 cor e marca-d’água.

**Não fazer:** girar ou inclinar o símbolo · trocar o ponto verde por vermelho (vermelho é alarme) · pintar o “+” de vermelho · contornar, sombrear ou dar gradiente ao logotipo · escrever “Medup”, “MEDUP” ou “Med Up” no logotipo (no texto corrido, escreva **MedUp**) · aplicar a cor sobre foto sem uma faixa de Noite ou Areia por baixo.

## 3. Cores

| Nome | Token | Hex | Uso |
| --- | --- | --- | --- |
| **Azul Plantão** | `blue` | `#1A4FF0` | A cor da marca. Botão principal, links, “up” do logotipo, plantão 24h. Texto branco em cima passa 6,1:1 |
| **Noite** | `ink` | `#0B1533` | Texto, fundo escuro, molduras. Substitui o preto |
| **Areia** | `paper` | `#F7F4EF` | Fundo das telas. Morno, de casa, e não o branco de hospital |
| **Branco** | `surface` | `#FFFFFF` | Cartões sobre Areia |
| **Verde Online** | `green` | `#12B886` | Ponto “online”, confirmação, “salvo”. **Não é cor de texto** (2,5:1) |
| **Verde Texto** | `green-ink` | `#0A7F5C` | Texto de sucesso (4,9:1) |
| **Menta** | `online` | `#2EE6A6` | O ponto verde sobre Azul ou Noite |
| **Azul Claro** | `blue-2` | `#7C9BFF` | “up” e destaques sobre Noite |
| **Névoa** | `mist` | `#E8EEFF` | Fundos de ícones e chips azuis |
| **Pêssego** | `peach` | `#FFE6D8` | Calor: família, visita em casa, datas especiais. Só fundo |
| **Âmbar** | `amber` | `#F5A524` | Atenção: estoque de remédio acabando, lembrete atrasado |
| **Alarme** | `red` | `#D93A40` | **Só** sinais de alarme, 192, erro grave. Nunca decorativo |
| **Cinza** | `grey` | `#626878` | Texto secundário (5:1 sobre Areia) |
| **Linha** | `line` | `#E9E3D9` | Bordas de cartão e divisórias |

**Proporção em uma tela:** cerca de 60% Areia/Branco, 25% Noite (texto), 12% Azul Plantão, 3% de verde, âmbar e alarme juntos. O azul vale mais quanto menos aparece: um botão principal por tela.

## 4. Tipografia

**Plus Jakarta Sans**, uma família só, servida pelo próprio app (`/fonts`, sem Google Fonts, funciona offline). Ela é humanista, tem números muito legíveis (doses, horários, preços) e continua clara para quem tem 60+ anos.

| Estilo | Tamanho / entrelinha | Peso | Uso |
| --- | --- | --- | --- |
| Display | 30 / 32 | 700 | Título de tela (“Seu médico, a qualquer hora”) |
| Título | 22 / 28 | 700 | Seções |
| Subtítulo | 16 / 22 | 600 | Nome de cartão, nome do médico |
| Corpo | 15 / 22 | 400 | Texto |
| Apoio | 13 / 18 | 500 | Legendas, hora, observações |
| Rótulo | 11 / 14 | 700, maiúsculas, +6% | “SEU MÉDICO DE REFERÊNCIA” |
| Número | 32 / 34 | 700, `tabular-nums` | Preço, contadores, dose |

Títulos com entreletra negativa (−1 a −4%). Nunca menos de 13 px para informação de saúde.

## 5. Forma: o canto do balão

A assinatura de forma vem do símbolo. **Cartões principais têm três cantos bem arredondados e o canto inferior esquerdo quase reto** (raio 6–8), como a ponta de um balão de conversa. Use em: cartão do plantão 24h, cartão do médico de referência, balões do chat (o do paciente aponta para a direita). Os demais cartões têm cantos iguais de 20–22.

Raios: 6 (ponta do balão) · 12 (campos) · 18 (botões) · 22 (cartões) · 28 (destaques) · 999 (chips).
Espaçamento em passos de 4: 4 · 8 · 12 · 16 · 20 · 24 · 32.

## 6. Ícones

Linha de 1,9 px, pontas e junções arredondadas, grade 24, cor herdada (`currentColor`). Ícone dentro de um quadrado Névoa com cantos de 12 quando abre um cartão. Sem ícones preenchidos, exceto o de encerrar chamada. Nada de estetoscópio, ECG ou cruz como enfeite: o símbolo já diz “saúde”.

## 7. Voz

- **Fala como médico de família:** perto, calmo, direto. “Você”, frases curtas, verbo na frente.
- **Diz o que acontece agora:** “Dra. Helena está online”, “Seu remédio das 19:30”.
- **Nunca promete cura**, nunca usa marca de remédio em conteúdo educativo, nunca diz “plano de saúde” (o MedUp é assinatura de serviços médicos).
- **No alarme, a voz muda:** curta e imperativa. “Ligue 192 agora.” Sem emoji.
- O assistente sempre se apresenta como **virtual**, não diagnostica e não muda dose.

| Em vez de | Escreva |
| --- | --- |
| “Solicitar atendimento emergencial” | “Falar com um médico agora” |
| “Usuário” | o nome da pessoa |
| “Cadastro realizado com sucesso!” | “Pronto, sua conta está criada.” |

## 8. Aplicações

- **Ícone do app** (`icon-512.png`, `icon-maskable.png` com zona segura de 80%, `apple-touch-icon.png`), **favicon** em SVG.
- **Imagem de compartilhamento** 1200×630 (`og.png`): fundo Noite com luz Azul Plantão no canto, assinatura branca e a frase “Seu médico, a qualquer hora.”
- **Receita e documentos:** símbolo + medup no topo, sempre em Noite sobre branco.
- **Tela de abertura do app:** ícone sobre Areia.

---

*Identidade visual v1 · dezembro de 2026 · NexusUp Company.*
