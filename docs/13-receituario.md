# 13 · Receituário com posologia da bula

Tela de receita do app do médico (durante a consulta → **Receita**). Objetivo: prescrever em poucos toques,
com a posologia da bula já na tela e conferência automática de dose.

## Fluxo
1. **Paciente:** nome, idade e peso no topo. A idade vem do cadastro (dependentes) e pode ser editada; bebês em meses (`8m`).
   Criança sem peso: o app pede o peso antes de calcular.
2. **Buscar** por nome, marca ou sintoma ("febre", "diarreia", "alergia").
3. **Apresentação:** o app escolhe sozinho a mais adequada (gotas/suspensão para criança, comprimido para adulto).
4. **Posologia da bula** aparece em destaque (adulto e criança, com a faixa que vale para o paciente) e o formulário
   já vem preenchido com a dose da bula (selo "da bula"). Link para a bula completa no bulário da ANVISA.
5. O médico ajusta: dose, frequência (chips), "se necessário" + condição, duração (chips ou número), orientação e quantidade.
   Remédios em mg/kg/dia (amoxicilina, cefalexina, prednisolona) têm o campo de mg/kg/dia com a faixa da bula.
6. **Conferência automática:**
   - dose por vez e total do dia contra o máximo da bula (vermelho; para adicionar, o médico marca "Confirmo a dose fora da bula");
   - mg/kg/dia acima da dose usual (amarelo) ou do teto (vermelho);
   - idade/peso contraindicados (bloqueia a apresentação);
   - remédio repetido na receita ou que o paciente já usa no app;
   - interações conferidas na bula (hoje: anti-inflamatório + losartana) e alerta de dengue para AINE (Ministério da Saúde);
   - antibiótico sem duração não entra.
7. **Prévia** mostra exatamente como sai na receita: `Tomar 15 gotas por via oral de 6 em 6 horas, se dor ou febre, por até 3 dias (no máximo 4 vezes ao dia).`
   Quantidade calculada (comprimidos, frascos de X mL, caixa).
8. Vários itens por receita; editar e remover. **Assinar e enviar**: antibióticos saem numa **receita separada**
   (2 vias, retida na farmácia, válida por 10 dias — RDC nº 471/2021); o resto numa receita comum.
9. Medicamento fora da lista: "Outro medicamento (texto livre)", sem conferência automática (avisado na tela).

## No app do paciente
- Receita formatada por via de uso ("USO ORAL", "USO INALATÓRIA"), número, medicamento, quantidade e modo de usar.
- **Criar lembretes desta receita** usa os itens estruturados (nome, dose, horários pelo intervalo). Itens "se necessário"
  não viram lembrete fixo. Nada é salvo sem o paciente confirmar.

## Bulário (`app/js/bulas.js`)
22 medicamentos comuns no plantão e na renovação:

| Grupo | Medicamentos |
|---|---|
| Dor e febre | dipirona, paracetamol, ibuprofeno |
| Antibióticos | amoxicilina, amoxicilina + clavulanato, azitromicina, cefalexina, nitrofurantoína |
| Alergia e corticoide | loratadina, desloratadina, prednisolona |
| Gastro | escopolamina (Buscopan), simeticona, loperamida, metoclopramida, ondansetrona, omeprazol |
| Uso contínuo | losartana, anlodipino, metformina |
| Outros | fluconazol 150 mg, salbutamol spray |

Cada item tem: apresentações (mg, mg/mL, gotas por mL, volume do frasco, unidades da caixa), texto resumido da bula
(adulto, criança, atenção), fonte, e uma função `calc(ctx, apresentação)` que devolve:
- `sug` — dose, frequência, se necessário, duração, orientação (o que preenche o formulário);
- `lim` — limites para conferir (`doseUn`, `doseMg`, `diaUn`, `diaMg`, `mgkgDia`, `usualMgkgDia`, `totalMg`, `diasMax`, `soft`);
- `faixa` — a regra da bula aplicada a este paciente;
- `err` (contraindicação por idade/peso), `needKg` (pede peso) ou `manual` (sem sugestão automática).

Volumes líquidos são arredondados **para baixo** (0,1 mL até 10 mL; 0,5 mL acima), para nunca passar da dose calculada.

### Fontes usadas
Textos de bula aprovados pela ANVISA, conferidos em 15/12/2026: Novalgina (Sanofi); paracetamol gotas 200 mg/mL
(Prati-Donaduzzi); ibuprofeno gotas 50 e 100 mg/mL (genéricos); amoxicilina (genéricos, ref. Amoxil); Clavulin e Clavulin BD (GSK);
azitromicina (genéricos); cefalexina (genéricos, ref. Keflex); Macrodantina; Claritin e genéricos; Desalex e genéricos;
prednisolona 3 mg/mL (Preni, genéricos) e ficha técnica SES-SP; Buscopan; Luftal; Imosec e genéricos; Plasil;
ondansetrona (genéricos) e ficha SES-SP; omeprazol (genéricos); losartana (genéricos, ref. Cozaar); anlodipino (genéricos, ref. Norvasc);
Glifage (Merck); fluconazol 150 mg (genéricos); Aerolin (GSK). Alerta de dengue: manejo da dengue do Ministério da Saúde.

### Como adicionar um medicamento
1. Abrir a bula vigente no bulário da ANVISA (bula do profissional, de preferência a do medicamento de referência).
2. Criar a entrada em `BULAS` com `apres`, `txt`, `fonte` e `calc`. Usar só números escritos na bula; o que não estiver na bula fica fora.
3. Se for antibiótico (lista da RDC 471/2021), marcar `atm: true`.
4. Testar adulto e criança em `tests/receituario.py` e pedir conferência de um farmacêutico ou do médico parceiro.

## Limites do protótipo (antes do lançamento)
- Base própria e pequena. Para produção: plataforma de prescrição com base licenciada e atualizada (ex.: Memed, Nexodata)
  ou bulário estruturado, com assinatura ICP-Brasil, envio por SMS/WhatsApp e validação na farmácia.
- Sem cadastro de alergias e de função renal/hepática: entram na ficha de saúde do paciente e na conferência.
- Interações: só as conferidas; uma base completa de interações vem com a plataforma de prescrição.
- Controlados (Portaria 344) não estão no bulário: exigem receituário próprio e SNCR.
- A decisão da dose é sempre do médico; o app resume e confere a bula.
