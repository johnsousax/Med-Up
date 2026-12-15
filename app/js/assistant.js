/* MedUp — Assistente do paciente (versão de demonstração com respostas programadas).
   Na próxima fase as respostas abertas passam a vir de um modelo de IA (Claude API) por uma
   função no servidor, mantendo as mesmas regras de segurança daqui:
   - sempre avisa que é um assistente virtual;
   - não dá diagnóstico, prognóstico nem decisão de tratamento (Resolução CFM nº 2.454/2026);
   - sinais de alarme levam ao 192 / plantão;
   - nada é salvo sem o paciente confirmar. */
'use strict';

const MED_INFO = {
  losartana: 'é usada para controlar a pressão alta.',
  metformina: 'é usada no controle do açúcar no sangue (diabetes tipo 2).',
  paracetamol: 'é usado para dor e febre.',
  dipirona: 'é usada para dor e febre.',
  ibuprofeno: 'é um anti-inflamatório usado para dor, febre e inflamação.',
  omeprazol: 'reduz a acidez do estômago.',
  sinvastatina: 'ajuda a baixar o colesterol.',
  atorvastatina: 'ajuda a baixar o colesterol.',
  amoxicilina: 'é um antibiótico. Tome até o fim, no horário certo, mesmo se melhorar antes.',
  'vitamina d': 'é um suplemento de vitamina D.',
  levotiroxina: 'repõe o hormônio da tireoide. Costuma ser tomada em jejum.',
  insulina: 'controla o açúcar no sangue. A dose é sempre a que o médico definiu.'
};

/* lê uma linha de receita: "Losartana 50 mg — 1 comprimido pela manhã" */
function timesFromText(t) {
  t = t.toLowerCase();
  const ev = t.match(/(?:a cada|de)\s*(\d{1,2})\s*(?:em\s*\d{1,2}\s*)?(?:h|horas)\b/);
  if (ev) { const n = Number(ev[1]); if (n >= 4 && n <= 24) { const out = []; for (let m = 7 * 60; out.length < Math.round(24 / n); m += n * 60) out.push(fromMin(m % 1440)); return out; } }
  const exp = [...t.matchAll(/\b([01]?\d|2[0-3])(?::|h)([0-5]\d)?/g)].map(m => pad2(m[1]) + ':' + (m[2] || '00'));
  if (exp.length) return [...new Set(exp)].sort();
  if (/almo[cç]o.*jantar/.test(t)) return ['12:30', '19:30'];
  if (/(3|tr[eê]s) vezes/.test(t)) return ['07:00', '15:00', '23:00'];
  if (/(2|duas) vezes/.test(t)) return ['08:00', '20:00'];
  if (/manh[aã]|jejum|caf[eé]/.test(t)) return ['08:00'];
  if (/noite|deitar|dormir/.test(t)) return ['21:00'];
  if (/almo[cç]o/.test(t)) return ['12:30'];
  return [];
}
const CMD = /^(?:\s*(?:quero|preciso|por favor|adicionar|adicione|adiciona|cadastrar|cadastre|cadastra|incluir|inclua|criar|crie|cria|um|uma|novo|nova|lembrete|lembretes|lembrar|lembre|me|de|do|da|tomar|o|a|rem[eé]dio|para|pra)\b[\s,:]*)+/i;
function parseMedLine(line) {
  const dm = line.match(/(\d+[.,]?\d*)\s*(mg|mcg|ml|g|ui|gotas)\b/i);
  let name = (String(line).replace(CMD, '').split(/\d|—| - |,/)[0] || '').trim();
  name = name.replace(/\s+(?:às|as|de|das|do|todo|toda|todos|a cada|cada|pela|pelo|no|na|ao|em)(?:\s.*)?$/i, '').trim();
  const instr = (line.split(/—| - /)[1] || '').trim().replace(/\.$/, '');
  return { name: name.replace(/(^|\s)\S/g, c => c.toUpperCase()), dose: dm ? dm[1] + ' ' + dm[2].toLowerCase().replace('ui', 'UI') : '', times: timesFromText(line), instructions: instr };
}
function medsFromDoc(doc) {
  if (Array.isArray(doc.items) && doc.items.length)   // receita estruturada (v0.4): só itens com horário fixo
    return doc.items.filter(i => !i.livre && !i.sn && !i.freqTxt && i.dose > 0).map(i => ({ name: i.rotulo, dose: nfmt(i.dose) + ' ' + unTxt(i.dose, i.f), times: !i.h || i.h >= 24 ? ['08:00'] : timesFromText('a cada ' + i.h + ' horas'), instructions: String(i.linha || '').slice(0, 160) }));
  return String(doc.body || '').split('\n').filter(l => /\d+\s*(mg|mcg|ml|g|ui|gotas)/i.test(l)).map(parseMedLine).filter(m => m.name);
}

/* ---------- respostas ---------- */
const RX = {
  emerg: /dor (forte )?no peito|aperto no peito|falta de ar|n[aã]o consigo respirar|desmai|convuls|\bavc\b|derrame|boca torta|um lado do corpo|sangramento (forte|intenso)|vomitando sangue|overdose|intoxica|tomei (muitos|v[aá]rios|a cartela|o vidro)/i,
  self: /me matar|suic[ií]d|tirar (a )?minha vida|n[aã]o quero mais viver|me machucar|acabar com tudo/i,
  missed: /esqueci|esquecer|n[aã]o tomei|perdi (a|o) (dose|hor)/i,
  interact: /posso tomar|junto com|misturar|intera[cç]|com [aá]lcool|bebida|cerveja|vinho/i,
  change: /aumentar|diminuir|dobrar|parar de tomar|suspender|trocar (o|de) rem|efeito colateral|rea[cç][aã]o|al[eé]rgi/i,
  add: /adicion|cadastr|inclu|novo rem|criar lembrete|lembrete|lembrar de tomar/i,
  importDoc: /importar|da receita|receita nova chegou/i,
  next: /pr[oó]xim|que horas|qual hor|hoje/i,
  list: /meus rem|lista|quais rem/i,
  stock: /estoque|acaband|acabar|comprar|renovar|receita nova/i,
  adh: /ades[aã]o|como estou|tomei tudo|minha semana/i,
  pressure: /press[aã]o\D{0,12}(\d{1,3})\s*(?:por|x|\/)\s*(\d{1,3})/i,
  glic: /glicemia\D{0,12}(\d{2,3})/i,
  weight: /peso\D{0,12}(\d{2,3}(?:[.,]\d)?)/i,
  appt: /consulta|agendar|marcar|especialista|m[eé]dic/i,
  docs: /atestado|documento|receita/i,
  visit: /visita|em casa|domic/i,
  bill: /boleto|pagamento|fatura|cobran|mensalidade|plano/i,
  info: /para que serve|o que [eé]|como tomar|bula|serve pra/i,
  hello: /^(oi|ol[aá]|bom dia|boa tarde|boa noite|e a[ií])\b/i
};
const A = (label, a, extra = {}) => Object.assign({ label, a }, extra);

function assist(text) {
  const t = text.trim(), lo = t.toLowerCase(), meds = myMeds();
  const medHit = meds.find(m => lo.includes(m.name.toLowerCase())) || null;
  if (RX.self.test(t)) return { text: 'Sinto muito que você esteja passando por isso. Você não está sozinha. Ligue agora para o CVV no 188 (24 horas, gratuito) ou para o 192 se estiver em perigo. Posso chamar um médico do plantão para conversar com você agora.', actions: [A('Falar com o plantão agora', 'sos')] };
  if (RX.emerg.test(t)) return { text: 'Isso pode ser uma emergência. Ligue agora para o 192 (SAMU) ou vá ao pronto-socorro mais próximo. Se não for grave, o plantão do MedUp atende em minutos.', actions: [A('Chamar o plantão MedUp', 'sos')] };
  let m;
  if ((m = t.match(RX.pressure))) {
    let s = Number(m[1]), d = Number(m[2]); if (s < 30) { s *= 10; d *= 10; }
    const val = (s >= 100 ? s / 10 : s) + '/' + (d >= 30 ? d / 10 : d);
    put('medup_health_logs', { id: newId(), patient_name: me().name, kind: 'pressao', value: val });
    if (s >= 180 || d >= 120) return { text: `Anotei ${val} no seu diário. Esse valor está muito alto. Se tiver dor de cabeça forte, dor no peito, falta de ar ou visão embaçada, ligue 192. Se não, fale com o plantão agora.`, actions: [A('Falar com o plantão', 'sos')] };
    return { text: `Anotei sua pressão ${val} no diário. O médico vê o histórico no seu prontuário.` };
  }
  if ((m = t.match(RX.glic))) {
    const v = Number(m[1]); put('medup_health_logs', { id: newId(), patient_name: me().name, kind: 'glicemia', value: String(v) });
    if (v < 70) return { text: `Anotei glicemia ${v}. Está baixa. Siga o que seu médico orientou para hipoglicemia e, se tiver confusão ou desmaio, ligue 192. Quer falar com o plantão?`, actions: [A('Falar com o plantão', 'sos')] };
    if (v > 300) return { text: `Anotei glicemia ${v}. Está muito alta. Fale com o plantão agora.`, actions: [A('Falar com o plantão', 'sos')] };
    return { text: `Anotei glicemia ${v} mg/dL no seu diário.` };
  }
  if ((m = t.match(RX.weight)) && !RX.pressure.test(t)) { put('medup_health_logs', { id: newId(), patient_name: me().name, kind: 'peso', value: m[1].replace(',', '.') + ' kg' }); return { text: `Anotei seu peso: ${m[1]} kg.` }; }
  if (RX.missed.test(t)) {
    const who = medHit ? medHit.name : 'o remédio';
    return { text: `Não tome duas doses juntas para compensar. O que fazer quando se esquece ${medHit ? 'a ' + who : 'uma dose'} está na bula: em geral, se estiver perto do próximo horário, espere por ele. Na dúvida, o plantão responde agora.`, actions: [A('Perguntar ao plantão', 'sos'), A('Ver meus horários', 'p-tab', { v: 'meds' })] };
  }
  if (RX.interact.test(t)) return { text: 'Não consigo avaliar com segurança se remédios podem ser tomados juntos, ou com bebida. Isso precisa de um médico ou farmacêutico. O plantão responde em minutos.', actions: [A('Perguntar ao plantão', 'sos')] };
  if (RX.change.test(t)) return { text: 'Não mude, dobre nem pare um remédio por conta própria: quem decide é o médico. Se tiver reação como manchas na pele, inchaço ou falta de ar, procure o plantão agora.', actions: [A('Falar com o plantão', 'sos'), A('Agendar com ' + refDoc().name, 'p-book', { id: refDoc().id })] };
  if (RX.importDoc.test(t)) { const doc = D.documents.filter(d => d.type === 'Receita').slice(-1)[0]; if (doc) return { text: 'Encontrei sua última receita. Vou montar os lembretes para você conferir.', actions: [A('Conferir e salvar', 'med-from-doc', { id: doc.id })] }; return { text: 'Ainda não há receita no app.' }; }
  if (RX.add.test(t)) {
    const pm = parseMedLine(t);
    return { text: pm.name ? `Vou preparar os lembretes de ${pm.name}${pm.times.length ? ' às ' + pm.times.join(', ') : ''}. Confira antes de salvar.` : 'Vamos cadastrar. Preencha nome, dose e horários.', actions: [A('Conferir e salvar', 'med-new', { pre: pm })] };
  }
  if (RX.info.test(t) || (medHit && /\?/.test(t))) {
    const key = Object.keys(MED_INFO).find(k => lo.includes(k));
    if (key) { const mm = meds.find(x => x.name.toLowerCase().includes(key)); return { text: `${key[0].toUpperCase() + key.slice(1)} ${MED_INFO[key]}${mm ? ' Seu horário: ' + mm.times.join(', ') + '. Como tomar: ' + (mm.instructions || 'conforme a receita') + '.' : ''} A bula completa fica no Bulário Eletrônico da Anvisa.` }; }
    return { text: 'Ainda não tenho esse remédio na minha lista. A bula oficial fica no Bulário Eletrônico da Anvisa, e o plantão tira a dúvida agora.', actions: [A('Perguntar ao plantão', 'sos')] };
  }
  if (RX.adh.test(t)) { const a = adherence(); return { text: a == null ? 'Ainda não há doses registradas.' : `Nos últimos 7 dias você registrou ${a}% das doses. ${a >= 80 ? 'Ótimo ritmo!' : 'Vamos melhorar: posso lembrar de novo 15 minutos depois de cada horário.'}` }; }
  if (RX.stock.test(t)) {
    const low = meds.filter(x => stockDays(x) != null && stockDays(x) <= 5);
    return { text: meds.map(x => `${x.name}: ${x.stock ?? '?'} un., dura ${stockDays(x) ?? '?'} dias`).join('\n') + (low.length ? '\nVale renovar a receita antes de acabar.' : ''), actions: low.length ? [A('Renovar com ' + refDoc().name, 'p-book', { id: refDoc().id })] : [] };
  }
  if (RX.list.test(t)) return { text: meds.length ? meds.map(x => `${x.name} ${x.dose || ''}: ${x.times.join(', ')}`).join('\n') : 'Nenhum remédio cadastrado ainda.', actions: [A('Adicionar remédio', 'med-new')] };
  if (RX.next.test(t)) { const n = nextDose(); return { text: n ? `Próximo: ${n.med.name} ${n.med.dose || ''} ${dayLabel(n.sched) === 'Hoje' ? 'hoje' : dayLabel(n.sched).toLowerCase()} às ${n.time}. ${n.med.instructions || ''}` : 'Não há próximos horários cadastrados.' }; }
  if (RX.visit.test(t)) return planCode() === 'casa' ? { text: 'Você pode pedir uma visita em casa e acompanhar o médico a caminho.', actions: [A('Pedir visita', 'p-go-visit')] } : { text: 'A visita em casa faz parte do plano Casa.', actions: [A('Conhecer o plano Casa', 'upsell')] };
  if (RX.bill.test(t)) { const P = planBy(planCode()), s = mainSub(); return { text: `Seu plano é o ${P.name}, ${money(P.price)} por mês${s && s.next_charge_at ? ', próxima cobrança em ' + ddmm(s.next_charge_at) : ''}.`, actions: [A('Ver perfil', 'p-tab', { v: 'perfil' })] }; }
  if (RX.docs.test(t)) return { text: 'Suas receitas e atestados ficam em Documentos, com assinatura digital.', actions: [A('Abrir documentos', 'p-tab', { v: 'docs' })] };
  if (RX.appt.test(t)) return { text: 'Posso te levar para marcar consulta.', actions: [A('Com ' + refDoc().name, 'p-book', { id: refDoc().id }), A('Especialista', 'p-go-spec'), A('Plantão agora', 'sos')] };
  if (RX.hello.test(t)) { const n = nextDose(); return { text: `Olá, ${firstName(me().name)}! ${n ? 'Seu próximo remédio é ' + n.med.name + ' às ' + n.time + '. ' : ''}Como posso ajudar?` }; }
  return { text: 'Posso ajudar com: horários dos remédios, o que fazer se esquecer uma dose, estoque e renovação de receita, anotar pressão ou glicemia, marcar consulta e chamar o plantão.', actions: [A('Meus horários', 'p-tab', { v: 'meds' }), A('Adicionar remédio', 'med-new'), A('Plantão agora', 'sos')] };
}

function chatSend(text) {
  text = String(text || '').trim().slice(0, 600); if (!text) return;
  put('medup_ai_messages', { id: newId(), role: 'user', text });
  ui.p.typing = true; render();
  setTimeout(() => {
    let r; try { r = assist(text); } catch (e) { console.error(e); r = { text: 'Não consegui entender agora. Pode tentar de outro jeito?' }; }
    put('medup_ai_messages', { id: newId(), role: 'assistant', text: r.text, payload: r.actions && r.actions.length ? { actions: r.actions } : null, created_at: new Date(Date.now() + 5).toISOString() });
    ui.p.typing = false; ui._chatBottom = true; render();
  }, 550);
}

function sPChat() {
  const msgs = D.ai.slice(-40);
  const hello = { role: 'assistant', text: `Olá, ${firstName(me().name)}! Sou o assistente do MedUp. Lembro seus remédios na hora certa, anoto pressão e glicemia e te levo ao médico quando precisar. Não substituo o médico.` };
  const chips = ['Qual meu próximo remédio?', 'Esqueci de tomar', 'Meu estoque', 'Anota pressão 12 por 8', 'Adicionar remédio'];
  return `<div class="body chatb" id="chatb"><div style="padding-top:6px">${pBar('Assistente MedUp')}</div>
 <div class="pad col" style="gap:8px;padding-top:0">
 <div class="aibadge">${I('shield', '')}Assistente virtual · versão de demonstração · em emergência ligue 192</div>
 ${[hello].concat(msgs).map(mm => `<div class="msg ${mm.role}"><div class="bub">${esc(mm.text).replace(/\n/g, '<br>')}</div>
  ${mm.payload && mm.payload.actions ? `<div class="macts">${mm.payload.actions.map((a, i) => `<button class="opt" data-a="ai-act" data-mid="${mm.id}" data-ix="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div>`).join('')}
 ${ui.p.typing ? '<div class="msg assistant"><div class="bub typing"><i></i><i></i><i></i></div></div>' : ''}
 </div></div>
 <div class="chatin"><div class="chips">${chips.map(c => `<button class="opt" data-a="ai-chip" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <form class="row" data-form="chat" style="gap:8px"><input class="field" id="chatq" placeholder="Escreva sua dúvida…" autocomplete="off" value="${esc(ui.p.chatDraft || '')}"><button class="btn sendb" aria-label="Enviar">${I('send')}</button></form></div>`;
}
