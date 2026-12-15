/* MedUp — bulário do receituário (protótipo).
   Posologia resumida das bulas aprovadas pela ANVISA (texto do paciente/profissional do medicamento de referência
   ou genérico citado em "fonte"). Serve para o médico conferir e preencher mais rápido: a decisão da dose é sempre dele.
   Antes do lançamento: revisão por farmacêutico e troca por base licenciada (ex.: plataforma de prescrição). */
'use strict';

const UNI = { cp: ['comprimido', 'comprimidos'], caps: ['cápsula', 'cápsulas'], drg: ['drágea', 'drágeas'], gt: ['gota', 'gotas'], ml: ['mL', 'mL'], jato: ['jato', 'jatos'] };
const unTxt = (n, f) => (UNI[f] ? UNI[f][Number(n) === 1 ? 0 : 1] : f);
const nfmt = n => String(Math.round(Number(n) * 100) / 100).replace('.', ',');
const AP = (id, txt, f, o = {}) => Object.assign({ id, txt, f }, o);
const mgUn = ap => ap.f === 'gt' ? ap.mgMl / ap.gtMl : ap.f === 'ml' ? ap.mgMl : ap.f === 'jato' ? ap.mcg / 1000 : ap.mg;
const roundMl = v => (v < 10 ? Math.floor(v * 10 + 1e-9) / 10 : Math.floor(v * 2 + 1e-9) / 2);   // arredonda para baixo: nunca passa da dose calculada
const adultoPor = (c, anos, kg) => (kg && c.kg != null ? c.kg >= kg : (c.anos == null || c.anos >= anos));   // peso manda quando a bula usa peso
const faixaPeso = (kg, tab) => { let r = tab[0]; for (const b of tab) if (kg >= b[0]) r = b; return r; };
/* resultado de calc(): sug = sugestão da bula; lim = limites para checar; faixa = regra aplicada a este paciente */
const RS = (sug, lim, faixa, info) => ({ sug, lim: lim || {}, faixa, info: info || [] });
const ERR = (err, info) => ({ err, info: info || [] });
const PESO = (faixa) => ({ needKg: true, faixa, info: [] });
const MANUAL = (faixa, lim) => ({ manual: true, faixa, lim: lim || {}, info: [] });
const SN_DOR = { sn: true, cond: 'se dor ou febre' };

const DIP_TAB = [[5, 8, 2, 5, 20], [9, 15, 3, 10, 40], [16, 23, 5, 15, 60], [24, 30, 8, 20, 80], [31, 45, 10, 30, 120], [46, 53, 15, 35, 140]];

const BULAS = [
  { id: 'dipirona', nome: 'Dipirona monoidratada', ref: 'Novalgina', classe: 'Analgésico e antitérmico', tags: 'dor febre metamizol', fonte: 'Bula Novalgina (Sanofi)',
    apres: [AP('gt', 'Gotas 500 mg/mL', 'gt', { mgMl: 500, gtMl: 20, vol: 20 }), AP('cp500', 'Comprimido 500 mg', 'cp', { mg: 500, cx: 10 })],
    txt: { adulto: 'Acima de 15 anos: gotas, 20 a 40 gotas por dose, no máximo 40 gotas 4 vezes ao dia; comprimido 500 mg, 1 a 2 até 4 vezes ao dia.',
      crianca: 'Gotas por peso (dose · máximo/dia): 5–8 kg 2 a 5 · 20; 9–15 kg 3 a 10 · 40; 16–23 kg 5 a 15 · 60; 24–30 kg 8 a 20 · 80; 31–45 kg 10 a 30 · 120; 46–53 kg 15 a 35 · 140.',
      contra: 'Não usar abaixo de 3 meses ou de 5 kg.' },
    calc(c, ap) {
      if (c.anos == null || c.anos >= 15) return ap.id === 'cp500'
        ? RS(Object.assign({ dose: 1, h: 6 }, SN_DOR), { doseUn: 2, diaMg: 4000 }, '1 a 2 comprimidos por dose, até 4 vezes ao dia')
        : RS(Object.assign({ dose: 40, h: 6 }, SN_DOR), { doseUn: 40, diaUn: 160 }, '20 a 40 gotas por dose, até 4 vezes ao dia');
      if (ap.id === 'cp500') return ERR('Comprimido: só acima de 15 anos. Use as gotas.');
      if (c.anos < 0.25) return ERR('Contraindicado abaixo de 3 meses (bula).');
      if (!c.kg) return PESO('A dose das gotas é pela faixa de peso da bula.');
      if (c.kg < 5) return ERR('Contraindicado abaixo de 5 kg (bula).');
      const b = faixaPeso(c.kg, DIP_TAB);
      return RS(Object.assign({ dose: b[3], h: 6 }, SN_DOR), { doseUn: b[3], diaUn: b[4] }, `${b[0]} a ${b[1]} kg: ${b[2]} a ${b[3]} gotas por dose, no máximo ${b[4]} gotas por dia`,
        c.kg > 53 ? ['Peso acima da tabela infantil: usada a última faixa (46 a 53 kg).'] : []);
    } },

  { id: 'paracetamol', nome: 'Paracetamol', ref: 'Tylenol', classe: 'Analgésico e antitérmico', tags: 'dor febre acetaminofeno', fonte: 'Bula paracetamol gotas 200 mg/mL (Prati-Donaduzzi)',
    apres: [AP('gt', 'Gotas 200 mg/mL', 'gt', { mgMl: 200, gtMl: 15, vol: 15 }), AP('cp750', 'Comprimido 750 mg', 'cp', { mg: 750, cx: 20 }), AP('cp500', 'Comprimido 500 mg', 'cp', { mg: 500, cx: 20 })],
    txt: { adulto: 'Adultos e acima de 12 anos: 500 a 1.000 mg por dose, a cada 4 a 6 horas; no máximo 1.000 mg por dose e 4.000 mg por dia (gotas: 40 a 70 gotas, até 280 por dia).',
      crianca: 'Abaixo de 12 anos: 1 gota por kg por dose (10 a 15 mg/kg), a cada 4 a 6 horas, até 35 gotas por dose e no máximo 5 doses em 24 horas.',
      contra: 'Abaixo de 11 kg ou 2 anos: só com orientação médica.' },
    calc(c, ap) {
      if (c.anos == null || c.anos >= 12) return ap.f === 'gt'
        ? RS(Object.assign({ dose: 40, h: 6 }, SN_DOR), { doseUn: 70, diaUn: 280 }, '40 a 70 gotas a cada 4 a 6 horas, até 280 gotas por dia')
        : RS(Object.assign({ dose: 1, h: 6 }, SN_DOR), { doseMg: 1000, diaMg: 4000 }, '500 a 1.000 mg por dose a cada 4 a 6 horas, até 4.000 mg por dia');
      if (ap.f !== 'gt') return ERR('Comprimido: acima de 12 anos. Use as gotas.');
      if (!c.kg) return PESO('A dose das gotas é 1 gota por kg.');
      const d = Math.min(35, Math.max(1, Math.round(c.kg)));
      return RS(Object.assign({ dose: d, h: 6 }, SN_DOR), { doseUn: d, diaUn: d * 5 }, `1 gota/kg: ${d} gotas por dose, até 5 vezes em 24 horas`,
        c.kg < 11 || c.anos < 2 ? ['Bula: abaixo de 11 kg ou 2 anos, uso sob orientação médica.'] : []);
    } },

  { id: 'ibuprofeno', nome: 'Ibuprofeno', ref: 'Alivium', classe: 'Anti-inflamatório (AINE)', tags: 'dor febre inflamacao aine', fonte: 'Bulas ibuprofeno gotas 50 e 100 mg/mL (genéricos)',
    apres: [AP('gt50', 'Gotas 50 mg/mL', 'gt', { mgMl: 50, gtMl: 10, vol: 30 }), AP('gt100', 'Gotas 100 mg/mL', 'gt', { mgMl: 100, gtMl: 10, vol: 20 }), AP('cp400', 'Comprimido 400 mg', 'cp', { mg: 400, cx: 10 }), AP('cp600', 'Comprimido 600 mg', 'cp', { mg: 600, cx: 10 })],
    txt: { adulto: 'Adultos: 200 a 800 mg por dose, até 4 vezes ao dia; no máximo 3.200 mg por dia.',
      crianca: 'A partir de 6 meses: 50 mg/mL, 1 a 2 gotas/kg (2 gotas/kg na febre ≥ 39 °C) a cada 6 a 8 horas, até 40 gotas por dose e 160 por dia; 100 mg/mL, 1 gota/kg, até 20 gotas por dose.',
      contra: 'Não usar abaixo de 6 meses. Abaixo de 2 anos, só com orientação médica.' },
    calc(c, ap) {
      const info = ['Suspeita de dengue: o Ministério da Saúde contraindica anti-inflamatórios.'];
      if (c.anos == null || c.anos >= 12) {
        if (ap.f === 'cp') return RS(Object.assign({ dose: 1, h: 8 }, SN_DOR), { doseMg: 800, diaMg: 3200 }, '200 a 800 mg por dose, até 4 vezes ao dia', info);
        return ap.id === 'gt50' ? RS(Object.assign({ dose: 80, h: 8 }, SN_DOR), { doseUn: 160, diaUn: 640 }, '40 a 160 gotas (200 a 800 mg) por dose, até 4 vezes ao dia', info)
          : RS(Object.assign({ dose: 40, h: 8 }, SN_DOR), { doseUn: 80, diaUn: 320 }, '20 a 80 gotas (200 a 800 mg) por dose, até 4 vezes ao dia', info);
      }
      if (ap.f === 'cp') return ERR('Comprimido: acima de 12 anos. Use as gotas.');
      if (c.anos < 0.5) return ERR('Contraindicado abaixo de 6 meses (bula).');
      if (!c.kg) return PESO('A dose é por kg.');
      if (ap.id === 'gt50') { const d = Math.min(40, Math.round(c.kg)); return RS(Object.assign({ dose: d, h: 8 }, SN_DOR), { doseUn: Math.min(40, Math.round(c.kg * 2)), diaUn: 160 }, `1 a 2 gotas/kg: ${d} a ${Math.min(40, Math.round(c.kg * 2))} gotas por dose, a cada 6 a 8 horas, até 160 por dia`, info); }
      const d = Math.min(20, Math.round(c.kg)); return RS(Object.assign({ dose: d, h: 8 }, SN_DOR), { doseUn: 20, diaUn: 80 }, `1 gota/kg: ${d} gotas por dose, a cada 6 a 8 horas, até 80 por dia`, info);
    } },

  { id: 'amoxicilina', nome: 'Amoxicilina', ref: 'Amoxil', classe: 'Antibiótico (penicilina)', tags: 'antibiotico infeccao otite sinusite garganta', atm: true, fonte: 'Bula amoxicilina (genéricos, referência Amoxil)',
    apres: [AP('caps500', 'Cápsula 500 mg', 'caps', { mg: 500, cx: 21 }), AP('s250', 'Suspensão 250 mg/5 mL', 'ml', { mgMl: 50, vol: 150, obs: 'Agite antes de usar.' }), AP('s500', 'Suspensão 500 mg/5 mL', 'ml', { mgMl: 100, vol: 150, obs: 'Agite antes de usar.' })],
    txt: { adulto: 'Adultos e acima de 40 kg: 250 mg de 8 em 8 horas, até 500 mg de 8 em 8 horas nas infecções mais graves; dose alta até 6 g por dia.',
      crianca: 'Abaixo de 40 kg: 20 a 50 mg/kg/dia divididos de 8 em 8 horas; máximo de 150 mg/kg/dia.' },
    aj: c => (adultoPor(c, 12, 40) ? null : { label: 'mg/kg/dia', padrao: 50, min: 20, max: 50, teto: 150 }),
    calc(c, ap) {
      if (adultoPor(c, 12, 40)) return ap.f === 'ml'
        ? RS({ dose: roundMl(500 / ap.mgMl), h: 8 }, { diaMg: 6000 }, '250 a 500 mg de 8 em 8 horas (até 6 g/dia)')
        : RS({ dose: 1, h: 8 }, { diaMg: 6000 }, '250 a 500 mg de 8 em 8 horas (até 6 g/dia)');
      if (ap.f !== 'ml') return ERR('Cápsula: para crianças com menos de 40 kg use a suspensão.');
      if (!c.kg) return PESO('A dose é por kg.');
      const k = c.aj || 50, mg = k * c.kg / 3;
      return RS({ dose: roundMl(mg / ap.mgMl), h: 8 }, { mgkgDia: 150, usualMgkgDia: 50, diaMg: 6000 }, `${nfmt(k)} mg/kg/dia ÷ 3 = ${nfmt(Math.round(mg))} mg por dose`);
    } },

  { id: 'amoxclav', nome: 'Amoxicilina + clavulanato de potássio', ref: 'Clavulin', classe: 'Antibiótico (penicilina + inibidor)', tags: 'antibiotico infeccao clavulin', atm: true, fonte: 'Bulas Clavulin e Clavulin BD (GSK)',
    apres: [AP('cp875', 'Comprimido 875 mg + 125 mg', 'cp', { mg: 875, cx: 14 }), AP('cp500', 'Comprimido 500 mg + 125 mg', 'cp', { mg: 500, cx: 21 })],
    txt: { adulto: '875 mg + 125 mg: 1 comprimido de 12 em 12 horas (uso adulto). 500 mg + 125 mg: 1 comprimido de 8 em 8 horas (acima de 12 anos).',
      crianca: 'Comprimidos: não indicados abaixo de 12 anos. Suspensão pediátrica ainda não está neste bulário.' },
    calc(c, ap) {
      if (ap.id === 'cp875') return c.anos != null && c.anos < 18 ? ERR('875 mg + 125 mg: uso adulto (bula).') : RS({ dose: 1, h: 12 }, { diaUn: 2, soft: true }, '1 comprimido de 12 em 12 horas');
      return c.anos != null && c.anos < 12 ? ERR('Comprimido: acima de 12 anos (bula).') : RS({ dose: 1, h: 8 }, { diaUn: 3, soft: true }, '1 comprimido de 8 em 8 horas');
    } },

  { id: 'azitromicina', nome: 'Azitromicina', ref: 'Zitromax', classe: 'Antibiótico (macrolídeo)', tags: 'antibiotico infeccao garganta pneumonia', atm: true, fonte: 'Bulas azitromicina comprimido e suspensão (genéricos)',
    apres: [AP('cp500', 'Comprimido 500 mg', 'cp', { mg: 500, cx: 3 }), AP('susp', 'Suspensão 200 mg/5 mL (frasco 600 mg)', 'ml', { mgMl: 40, vol: 15, obs: 'Agite antes de usar.' })],
    txt: { adulto: 'Adultos e acima de 45 kg: 500 mg 1 vez ao dia por 3 dias (total 1.500 mg).',
      crianca: 'Abaixo de 45 kg: 10 mg/kg 1 vez ao dia por 3 dias (total 30 mg/kg). Faringite estreptocócica: 10 ou 20 mg/kg/dia por 3 dias. Nunca acima de 500 mg por dia nem 1.500 mg no total.' },
    calc(c, ap) {
      if (adultoPor(c, 12, 45)) return RS({ dose: ap.f === 'ml' ? 12.5 : 1, h: 24, dias: 3 }, { diaMg: 500, totalMg: 1500 }, '500 mg 1 vez ao dia por 3 dias');
      if (ap.f !== 'ml') return ERR('Comprimido: para crianças com menos de 45 kg use a suspensão.');
      if (!c.kg) return PESO('A dose é por kg.');
      const mg = Math.min(500, 10 * c.kg);
      return RS({ dose: roundMl(mg / ap.mgMl), h: 24, dias: 3 }, { diaMg: Math.min(500, 20 * c.kg), usualMgkgDia: 10, totalMg: 1500 }, `10 mg/kg = ${nfmt(Math.round(mg))} mg 1 vez ao dia por 3 dias`);
    } },

  { id: 'cefalexina', nome: 'Cefalexina', ref: 'Keflex', classe: 'Antibiótico (cefalosporina)', tags: 'antibiotico infeccao pele cistite garganta', atm: true, fonte: 'Bula cefalexina (genéricos, referência Keflex)',
    apres: [AP('caps500', 'Cápsula 500 mg', 'caps', { mg: 500, cx: 8 }), AP('s250', 'Suspensão 250 mg/5 mL', 'ml', { mgMl: 50, vol: 100, obs: 'Agite antes de usar.' })],
    txt: { adulto: 'Adultos: 1 a 4 g por dia em doses divididas; usual 250 mg de 6 em 6 horas. Faringite estreptocócica, pele e cistite: 500 mg de 12 em 12 horas. Acima de 4 g/dia, considerar via injetável.',
      crianca: '25 a 50 mg/kg/dia em doses divididas. Infecção por estreptococo: no mínimo 10 dias.' },
    aj: c => (adultoPor(c, 12, 40) ? null : { label: 'mg/kg/dia', padrao: 50, min: 25, max: 50, teto: 100 }),
    calc(c, ap) {
      if (adultoPor(c, 12, 40)) return RS({ dose: ap.f === 'ml' ? 10 : 1, h: 6 }, { diaMg: 4000 }, '250 a 500 mg de 6 em 6 horas (até 4 g/dia)');
      if (ap.f !== 'ml') return ERR('Cápsula: para crianças com menos de 40 kg use a suspensão.');
      if (!c.kg) return PESO('A dose é por kg.');
      const k = c.aj || 50, mg = k * c.kg / 4;
      return RS({ dose: roundMl(mg / ap.mgMl), h: 6 }, { mgkgDia: 100, usualMgkgDia: 50, diaMg: 4000 }, `${nfmt(k)} mg/kg/dia ÷ 4 = ${nfmt(Math.round(mg))} mg por dose`);
    } },

  { id: 'nitrofurantoina', nome: 'Nitrofurantoína', ref: 'Macrodantina', classe: 'Antibacteriano urinário', tags: 'antibiotico infeccao urinaria cistite itu', atm: true, fonte: 'Bula Macrodantina',
    apres: [AP('caps100', 'Cápsula 100 mg', 'caps', { mg: 100, cx: 28 })],
    txt: { adulto: '1 cápsula de 100 mg de 6 em 6 horas, por 7 a 10 dias, de preferência com alimentos.', crianca: 'Bula atual: uso adulto.', contra: 'Contraindicada na insuficiência renal moderada.' },
    calc(c) {
      if (c.anos != null && c.anos < 18) return ERR('Uso adulto (bula atual).');
      return RS({ dose: 1, h: 6, dias: 7, obs: 'Tomar com alimentos.' }, { diaMg: 400 }, '100 mg de 6 em 6 horas por 7 a 10 dias');
    } },

  { id: 'loratadina', nome: 'Loratadina', ref: 'Claritin', classe: 'Antialérgico', tags: 'alergia rinite coceira urticaria', fonte: 'Bula Claritin (Bayer) e genéricos',
    apres: [AP('cp10', 'Comprimido 10 mg', 'cp', { mg: 10, cx: 12 }), AP('xpe', 'Xarope 1 mg/mL', 'ml', { mgMl: 1, vol: 100 })],
    txt: { adulto: 'Adultos e acima de 12 anos: 10 mg 1 vez ao dia.', crianca: '2 a 12 anos: até 30 kg, 5 mL (5 mg) 1 vez ao dia; acima de 30 kg, 10 mL (10 mg).', contra: 'Xarope: acima de 2 anos. Comprimido: acima de 12 anos.' },
    calc(c, ap) {
      if (c.anos == null || c.anos >= 12) return RS({ dose: ap.f === 'ml' ? 10 : 1, h: 24 }, { diaMg: 10 }, '10 mg 1 vez ao dia');
      if (ap.f !== 'ml') return ERR('Comprimido: acima de 12 anos (bula).');
      if (c.anos < 2) return ERR('Abaixo de 2 anos: não indicado (bula).');
      if (!c.kg) return PESO('A dose depende de o peso ser até 30 kg ou acima.');
      const d = c.kg > 30 ? 10 : 5; return RS({ dose: d, h: 24 }, { diaMg: d }, `${c.kg > 30 ? 'acima' : 'até'} 30 kg: ${d} mL 1 vez ao dia`);
    } },

  { id: 'desloratadina', nome: 'Desloratadina', ref: 'Desalex', classe: 'Antialérgico', tags: 'alergia rinite coceira urticaria', fonte: 'Bula Desalex e genéricos',
    apres: [AP('cp5', 'Comprimido 5 mg', 'cp', { mg: 5, cx: 10 }), AP('xpe', 'Xarope 0,5 mg/mL', 'ml', { mgMl: 0.5, vol: 60 })],
    txt: { adulto: 'Adultos e acima de 12 anos: 5 mg (comprimido ou 10 mL) 1 vez ao dia.', crianca: '6 a 11 meses: 2 mL; 1 a 5 anos: 2,5 mL; 6 a 11 anos: 5 mL — 1 vez ao dia.', contra: 'Abaixo de 6 meses: não estabelecido.' },
    calc(c, ap) {
      if (c.anos == null || c.anos >= 12) return RS({ dose: ap.f === 'ml' ? 10 : 1, h: 24 }, { diaMg: 5 }, '5 mg 1 vez ao dia');
      if (ap.f !== 'ml') return ERR('Comprimido: acima de 12 anos. Use o xarope.');
      if (c.anos < 0.5) return ERR('Abaixo de 6 meses: não usar (bula).');
      const d = c.anos < 1 ? 2 : c.anos < 6 ? 2.5 : 5;
      return RS({ dose: d, h: 24 }, { diaMg: d * 0.5 }, `${c.anos < 1 ? '6 a 11 meses' : c.anos < 6 ? '1 a 5 anos' : '6 a 11 anos'}: ${nfmt(d)} mL 1 vez ao dia`);
    } },

  { id: 'prednisolona', nome: 'Prednisolona (fosfato sódico)', ref: 'Predsim', classe: 'Corticoide oral', tags: 'corticoide asma alergia inflamacao crise', fonte: 'Bulas prednisolona solução oral 3 mg/mL (Preni, genéricos)',
    apres: [AP('sol3', 'Solução oral 3 mg/mL', 'ml', { mgMl: 3, vol: 60 })],
    txt: { adulto: 'Adultos: dose inicial de 5 a 60 mg por dia, conforme a doença; no máximo 80 mg por dia. Uso prolongado: retirar aos poucos.', crianca: 'Crianças: 0,14 a 2 mg/kg/dia, em 1 a 4 tomadas.' },
    aj: c => (c.anos != null && c.anos < 12 ? { label: 'mg/kg/dia', padrao: 1, min: 0.14, max: 2, teto: 2, passo: 0.1 } : { label: 'mg por dia', padrao: 20, min: 5, max: 60, teto: 80 }),
    calc(c, ap) {
      if (c.anos == null || c.anos >= 12) { const mg = c.aj || 20; return RS({ dose: roundMl(mg / ap.mgMl), h: 24, obs: 'Tomar pela manhã.' }, { diaMg: 80, usualDiaMg: 60 }, `${nfmt(mg)} mg 1 vez ao dia (bula: 5 a 60 mg/dia)`); }
      if (!c.kg) return PESO('A dose é por kg.');
      const k = c.aj || 1, mg = Math.min(80, k * c.kg);
      return RS({ dose: roundMl(mg / ap.mgMl), h: 24, obs: 'Tomar pela manhã.' }, { mgkgDia: 2, diaMg: 80 }, `${nfmt(k)} mg/kg/dia = ${nfmt(Math.round(mg * 10) / 10)} mg 1 vez ao dia`);
    } },

  { id: 'escopolamina', nome: 'Butilbrometo de escopolamina', ref: 'Buscopan', classe: 'Antiespasmódico', tags: 'colica dor abdominal espasmo', fonte: 'Bula Buscopan (drágeas e gotas)',
    apres: [AP('drg10', 'Drágea 10 mg', 'drg', { mg: 10, cx: 20 }), AP('gt', 'Gotas 10 mg/mL', 'gt', { mgMl: 10, gtMl: 20, vol: 20 })],
    txt: { adulto: 'Adultos e acima de 6 anos: 1 a 2 drágeas (10 a 20 mg) ou 20 a 40 gotas, 3 a 5 vezes ao dia.', crianca: '1 a 6 anos: 10 a 20 gotas 3 vezes ao dia (0,3 a 0,5 mg/kg por dose). Lactentes: 10 gotas 3 vezes ao dia. Até 3 meses: 1,5 mg/kg por dose, 3 vezes ao dia.', contra: 'Não usar continuamente sem investigar a causa da dor.' },
    calc(c, ap) {
      const sn = { sn: true, cond: 'se cólica' };
      if (c.anos == null || c.anos >= 6) return ap.f === 'gt' ? RS(Object.assign({ dose: 20, h: 8 }, sn), { doseUn: 40, diaUn: 200 }, '20 a 40 gotas, 3 a 5 vezes ao dia') : RS(Object.assign({ dose: 1, h: 8 }, sn), { doseUn: 2, diaUn: 10 }, '1 a 2 drágeas, 3 a 5 vezes ao dia');
      if (ap.f !== 'gt') return ERR('Drágea: acima de 6 anos. Use as gotas.');
      if (c.anos < 0.25) return MANUAL('Até 3 meses: 1,5 mg/kg por dose, 3 vezes ao dia — preencha a dose.');
      if (c.anos < 1) return RS(Object.assign({ dose: 10, h: 8 }, sn), { doseUn: 10, diaUn: 30 }, 'Lactentes: 10 gotas 3 vezes ao dia');
      const d = Math.min(20, Math.max(10, Math.round(c.kg || 10)));
      return RS(Object.assign({ dose: d, h: 8 }, sn), { doseUn: 20, diaUn: 60 }, '1 a 6 anos: 10 a 20 gotas 3 vezes ao dia');
    } },

  { id: 'simeticona', nome: 'Simeticona', ref: 'Luftal', classe: 'Antiflatulento', tags: 'gases colica distensao', fonte: 'Bula Luftal',
    apres: [AP('gt', 'Gotas 75 mg/mL', 'gt', { mgMl: 75, gtMl: 25, vol: 15 }), AP('cp40', 'Comprimido 40 mg', 'cp', { mg: 40, cx: 20 })],
    txt: { adulto: 'Acima de 12 anos e adultos: 13 gotas ou 1 comprimido 3 vezes ao dia; no máximo 500 mg por dia (166 gotas ou 12 comprimidos).', crianca: 'Lactentes: 3 a 5 gotas 3 vezes ao dia. Até 12 anos: 5 a 10 gotas 3 vezes ao dia; no máximo 60 gotas por dia.' },
    calc(c, ap) {
      const sn = { sn: true, cond: 'se gases' };
      if (c.anos == null || c.anos > 12) return ap.f === 'gt' ? RS(Object.assign({ dose: 13, h: 8 }, sn), { diaUn: 166 }, '13 gotas 3 vezes ao dia') : RS(Object.assign({ dose: 1, h: 8 }, sn), { diaUn: 12 }, '1 comprimido 3 vezes ao dia');
      if (ap.f !== 'gt') return ERR('Comprimido: em crianças use as gotas.');
      return c.anos < 1 ? RS(Object.assign({ dose: 5, h: 8 }, sn), { doseUn: 5, diaUn: 60 }, 'Lactentes: 3 a 5 gotas 3 vezes ao dia')
        : RS(Object.assign({ dose: 10, h: 8 }, sn), { doseUn: 10, diaUn: 60 }, 'Até 12 anos: 5 a 10 gotas 3 vezes ao dia');
    } },

  { id: 'loperamida', nome: 'Cloridrato de loperamida', ref: 'Imosec', classe: 'Antidiarreico', tags: 'diarreia', fonte: 'Bula Imosec e genéricos',
    apres: [AP('cp2', 'Comprimido 2 mg', 'cp', { mg: 2, cx: 12 })],
    txt: { adulto: 'Diarreia aguda: 2 comprimidos de início e 1 após cada evacuação líquida; no máximo 8 comprimidos (16 mg) por dia. Parar se as fezes ficarem firmes ou após 24 horas sem evacuar.', crianca: 'Uso exclusivamente adulto.', contra: 'Contraindicado em crianças e na diarreia com sangue ou febre alta.' },
    calc(c) {
      if (c.anos != null && c.anos < 18) return ERR('Contraindicado em crianças (uso exclusivamente adulto).');
      return RS({ dose: 1, freqTxt: 'após cada evacuação líquida', sn: false, obs: 'Primeira dose: 2 comprimidos.' }, { diaUn: 8 }, '2 comprimidos de início e 1 após cada evacuação líquida, até 8 por dia');
    } },

  { id: 'metoclopramida', nome: 'Cloridrato de metoclopramida', ref: 'Plasil', classe: 'Antiemético', tags: 'nausea vomito enjoo', fonte: 'Bula Plasil (Sanofi)',
    apres: [AP('cp10', 'Comprimido 10 mg', 'cp', { mg: 10, cx: 20 })],
    txt: { adulto: '1 comprimido 3 vezes ao dia, antes das refeições; no máximo 30 mg por dia e 5 dias de tratamento.', crianca: 'Comprimido: uso adulto.', contra: 'Contraindicado abaixo de 1 ano. Risco de reações extrapiramidais em jovens.' },
    calc(c) {
      if (c.anos != null && c.anos < 1) return ERR('Contraindicado abaixo de 1 ano (bula).');
      if (c.anos != null && c.anos < 18) return ERR('Comprimido: uso adulto (bula).');
      return RS({ dose: 1, h: 8, sn: true, cond: 'se náusea ou vômito', dias: 3, obs: 'Tomar antes das refeições.' }, { diaMg: 30, diasMax: 5 }, '10 mg até 3 vezes ao dia, no máximo 5 dias');
    } },

  { id: 'ondansetrona', nome: 'Cloridrato de ondansetrona', ref: 'Vonau', classe: 'Antiemético', tags: 'nausea vomito enjoo zofran', fonte: 'Bula ondansetrona comprimidos 4 e 8 mg (genéricos) e ficha técnica SES-SP',
    apres: [AP('cp4', 'Comprimido 4 mg', 'cp', { mg: 4, cx: 10 }), AP('cp8', 'Comprimido 8 mg', 'cp', { mg: 8, cx: 10 })],
    txt: { adulto: 'Na bula, esquemas de 8 mg 2 a 3 vezes ao dia (quimioterapia e radioterapia); dose diária máxima usual de 24 mg.', crianca: '4 mg acima de 2 anos; 8 mg acima de 11 anos. 2 a 11 anos: 4 mg 3 vezes ao dia por 1 a 2 dias.', contra: 'Indicações da bula brasileira: náusea e vômito por quimioterapia, radioterapia e pós-operatório. Outros usos ficam a critério do médico.' },
    calc(c, ap) {
      const sn = { sn: true, cond: 'se náusea ou vômito' };
      if (c.anos == null || c.anos >= 12) return RS(Object.assign({ dose: 1, h: 8 }, sn), { diaMg: 24 }, `${ap.mg} mg até 3 vezes ao dia (máx. 24 mg/dia)`);
      if (c.anos < 2) return ERR('Comprimido: a partir de 2 anos (bula).');
      if (ap.id === 'cp8') return ERR('8 mg: acima de 11 anos. Use 4 mg.');
      return RS(Object.assign({ dose: 1, h: 8 }, sn), { diaMg: 12 }, '2 a 11 anos: 4 mg até 3 vezes ao dia');
    } },

  { id: 'omeprazol', nome: 'Omeprazol', ref: 'Losec', classe: 'Protetor gástrico (IBP)', tags: 'azia refluxo gastrite estomago ulcera', fonte: 'Bula omeprazol cápsula 20 mg (genéricos)',
    apres: [AP('caps20', 'Cápsula 20 mg', 'caps', { mg: 20, cx: 28 })],
    txt: { adulto: '20 mg 1 vez ao dia antes do café da manhã, por 2 a 8 semanas conforme o caso; até 40 mg por dia.', crianca: 'Acima de 1 ano e 20 kg: 20 mg 1 vez ao dia.' },
    calc(c) {
      if (c.anos == null || c.anos >= 12) return RS({ dose: 1, h: 24, obs: 'Tomar em jejum, antes do café da manhã.' }, { diaMg: 40 }, '20 mg 1 vez ao dia (até 40 mg)');
      if (c.anos < 1) return ERR('Acima de 1 ano (bula).');
      if (!c.kg) return PESO('Cápsula de 20 mg: crianças acima de 20 kg.');
      if (c.kg < 20) return ERR('Cápsula de 20 mg: só acima de 20 kg (bula).');
      return RS({ dose: 1, h: 24, obs: 'Tomar em jejum, antes do café da manhã.' }, { diaMg: 20 }, 'Acima de 20 kg: 20 mg 1 vez ao dia');
    } },

  { id: 'losartana', nome: 'Losartana potássica', ref: 'Cozaar', classe: 'Anti-hipertensivo', tags: 'pressao alta hipertensao renovacao', fonte: 'Bula losartana potássica (genéricos, referência Cozaar)',
    apres: [AP('cp50', 'Comprimido 50 mg', 'cp', { mg: 50, cx: 30 })],
    txt: { adulto: '50 mg 1 vez ao dia; pode ser aumentada para 100 mg 1 vez ao dia. Insuficiência cardíaca: começa com 12,5 mg.', crianca: 'Uso adulto.' },
    calc(c) {
      if (c.anos != null && c.anos < 18) return ERR('Uso adulto (bula).');
      return RS({ dose: 1, h: 24, cont: true }, { diaMg: 100 }, '50 mg 1 vez ao dia (até 100 mg)');
    } },

  { id: 'anlodipino', nome: 'Besilato de anlodipino', ref: 'Norvasc', classe: 'Anti-hipertensivo', tags: 'pressao alta hipertensao angina renovacao', fonte: 'Bula besilato de anlodipino (genéricos, referência Norvasc)',
    apres: [AP('cp5', 'Comprimido 5 mg', 'cp', { mg: 5, cx: 30 })],
    txt: { adulto: 'Dose inicial de 5 mg 1 vez ao dia; no máximo 10 mg.', crianca: 'Segurança em crianças não estabelecida.' },
    calc(c) {
      if (c.anos != null && c.anos < 18) return ERR('Uso adulto (bula).');
      return RS({ dose: 1, h: 24, cont: true }, { diaMg: 10 }, '5 mg 1 vez ao dia (até 10 mg)');
    } },

  { id: 'metformina', nome: 'Cloridrato de metformina', ref: 'Glifage', classe: 'Antidiabético', tags: 'diabetes glicose acucar renovacao', fonte: 'Bula Glifage (Merck)',
    apres: [AP('cp850', 'Comprimido 850 mg', 'cp', { mg: 850, cx: 30 }), AP('cp500', 'Comprimido 500 mg', 'cp', { mg: 500, cx: 30 })],
    txt: { adulto: '500 mg: começa com 1 comprimido 2 vezes ao dia (café e jantar), até 5 por dia (2.500 mg). 850 mg: começa com 1 no café, até 3 por dia (2.550 mg). Tomar com as refeições.', crianca: 'Acima de 10 anos: no máximo 2.000 mg por dia.', contra: 'Avaliar a função renal.' },
    calc(c, ap) {
      if (c.anos != null && c.anos < 10) return ERR('Acima de 10 anos (bula).');
      const kid = c.anos != null && c.anos < 18;
      return ap.id === 'cp500' ? RS({ dose: 1, h: 12, cont: true, obs: 'Tomar no café da manhã e no jantar.' }, { diaMg: kid ? 2000 : 2500 }, '1 comprimido 2 vezes ao dia (máx. 5 por dia)')
        : RS({ dose: 1, h: 24, cont: true, obs: 'Tomar no café da manhã.' }, { diaMg: kid ? 2000 : 2550 }, '1 comprimido no café (máx. 3 por dia)');
    } },

  { id: 'fluconazol', nome: 'Fluconazol', ref: 'Zoltec', classe: 'Antifúngico', tags: 'candidiase fungo corrimento micose', fonte: 'Bula fluconazol 150 mg (genéricos)',
    apres: [AP('caps150', 'Cápsula 150 mg', 'caps', { mg: 150, cx: 1 })],
    txt: { adulto: 'Candidíase vaginal e balanite: 150 mg em dose única. Recorrente: 150 mg 1 vez por mês por 4 a 12 meses.', crianca: 'Dose única de 150 mg não recomendada abaixo de 18 anos, exceto com supervisão médica.', contra: 'Gestantes: há relatos de aborto espontâneo com 150 mg no 1º trimestre.' },
    calc(c) {
      return RS({ dose: 1, h: 0 }, { diaMg: 150, soft: true }, '150 mg em dose única', c.anos != null && c.anos < 18 ? ['Abaixo de 18 anos: só com supervisão médica (bula).'] : []);
    } },

  { id: 'salbutamol', nome: 'Sulfato de salbutamol', ref: 'Aerolin', classe: 'Broncodilatador', tags: 'asma chiado falta de ar bronquite bombinha', via: 'inalatória', fonte: 'Bula Aerolin spray (GSK)',
    apres: [AP('spray', 'Aerossol 100 mcg/jato (200 doses)', 'jato', { mcg: 100, doses: 200 })],
    txt: { adulto: 'Alívio da crise: 1 jato (100 mcg), podendo chegar a 2 jatos; não usar mais de 4 vezes ao dia.', crianca: 'Mesma dose; bebês e crianças se beneficiam do espaçador.', contra: 'Uso cada vez maior indica asma descontrolada: reavaliar.' },
    calc(c) {
      return RS({ dose: 2, h: 6, sn: true, cond: 'se falta de ar ou chiado', obs: c.anos != null && c.anos < 12 ? 'Usar com espaçador.' : '' }, { doseUn: 2, diaUn: 8 }, '1 a 2 jatos, até 4 vezes ao dia');
    } }
];

/* interações citadas nas bulas (só as conferidas) */
const RX_INTER = [
  { a: 'ibuprofeno', b: 'losartana', txt: 'Anti-inflamatório com losartana: pode reduzir o efeito na pressão e piorar a função dos rins (bula da losartana).' }
];
const bulaBy = id => BULAS.find(b => b.id === id);
const bulaLink = b => 'https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=' + encodeURIComponent(b.ref);
const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function bulaBusca(q) {
  const t = semAcento(q).trim(); if (!t) return BULAS;
  return BULAS.filter(b => t.split(/\s+/).every(w => semAcento([b.nome, b.ref, b.classe, b.tags].join(' ')).includes(w)));
}
