/* MedUp — receituário do médico.
   Busca no bulário → apresentação → posologia da bula já preenchida (com cálculo por peso nas crianças)
   → checagem de dose máxima, idade, duplicidade e interação → vários itens → assinar.
   Antibióticos saem numa receita separada (2 vias, retida na farmácia, válida por 10 dias). */
'use strict';

const HS = [[4, '4/4 h'], [6, '6/6 h'], [8, '8/8 h'], [12, '12/12 h'], [24, '1x ao dia'], [0, 'Dose única']];
const numIn = v => { const n = parseFloat(String(v || '').replace(',', '.')); return isFinite(n) ? n : null; };
const anosTxt = a => (a < 1 ? Math.max(1, Math.round(a * 12)) + (Math.round(a * 12) === 1 ? ' mês' : ' meses') : Math.floor(a) + (Math.floor(a) === 1 ? ' ano' : ' anos'));
const anosIn = a => (a < 1 ? Math.round(a * 12) + 'm' : String(Math.floor(a)));
function anosParse(v) {
  const t = String(v || '').trim().toLowerCase(); if (!t) return null;
  const m = t.match(/^(\d+[.,]?\d*)\s*(m|mes|meses|mês)$/); if (m) return numIn(m[1]) / 12;
  const n = numIn(t); return n != null && n >= 0 && n < 130 ? n : null;
}
const apBy = (b, id) => b.apres.find(a => a.id === id) || b.apres[0];
const curto = b => { const n = b.nome.replace(/^(Cloridrato|Besilato|Sulfato|Butilbrometo) de /i, '').replace(/\s*\(.*\)$/, ''); return n.charAt(0).toUpperCase() + n.slice(1); };
const conc = ap => { const m = ap.txt.match(/\d[\d.,]*\s*(?:mg|mcg)(?:\s*\+\s*\d[\d.,]*\s*mg)?(?:\s*\/\s*\d*\s*(?:mL|jato))?/); return m ? m[0] : ''; };
const formaTxt = ap => ap.txt.replace(conc(ap), '').replace(/\(.*\)/, '').trim().toLowerCase();

function rxState() {
  const d = ui.d, q = D.queue.find(x => x.id === d.callId); if (!q) return null;
  if (!d.rx || d.rx.qid !== q.id) {
    const p = D.patients.find(x => x.name === q.patient_name);
    d.rx = { qid: q.id, anos: p && p.age != null ? Number(p.age) : null, kg: null, items: [], cur: null, q: '', editIx: null };
  }
  return d.rx;
}
const rxCtx = r => ({ anos: r.anos, kg: r.kg, aj: r.cur ? r.cur.aj : null });
function rxRes(r) { const c = r.cur, b = bulaBy(c.drug); return b.calc(rxCtx(r), apBy(b, c.ap)); }
function rxApply(r) {
  const c = r.cur, b = bulaBy(c.drug), ap = apBy(b, c.ap), res = rxRes(r);
  const s = res.sug || {};
  Object.assign(c, { dose: res.sug ? s.dose : null, h: s.h != null ? s.h : (c.h != null ? c.h : 8), freqTxt: s.freqTxt || null, sn: !!s.sn, cond: s.cond || '', dias: s.dias || null, cont: !!s.cont,
    obs: [s.obs, ap.obs].filter(Boolean).join(' '), auto: true, ok: false });
}
function rxPickAp(r, b) {
  const kid = r.anos != null && r.anos < 12, ctx = { anos: r.anos, kg: r.kg };
  const liquido = a => ['gt', 'ml'].includes(a.f), sem = a => !b.calc(ctx, a).err;
  return (b.apres.find(a => sem(a) && (kid ? liquido(a) : !liquido(a) || a.f === 'jato')) || b.apres.find(sem) || b.apres[0]).id;
}

/* monta o item a partir do formulário: texto da receita, quantidade e checagens */
function rxBuild(r) {
  const c = r.cur;
  if (c.livre) return { livre: true, nome: c.lnome || '', titulo: c.lnome || '', curto: (c.lnome || '').split(' ')[0], linha: c.llinha || '', qtd: c.qtd || '', checks: [{ l: 'a', t: 'Sem conferência automática da bula.' }], over: false };
  const b = bulaBy(c.drug), ap = apBy(b, c.ap), res = rxRes(r), lim = res.lim || {}, kg = r.kg;
  const via = b.via || 'oral', u = c.dose, mgU = mgUn(ap), isMcg = ap.f === 'jato';
  const dosesDia = c.freqTxt ? null : c.h === 0 ? 1 : c.h ? 24 / c.h : null;
  const dias = c.h === 0 ? 1 : c.cont ? 30 : c.dias;
  const checks = []; let over = false;
  const R = t => { checks.push({ l: 'r', t }); over = true; }, A = t => checks.push({ l: 'a', t });
  if (res.err) R(res.err);
  let calc = '';
  if (u > 0 && !res.err) {
    const doseMg = u * mgU, un = n => unTxt(n, ap.f);
    if (lim.doseUn && u > lim.doseUn + 1e-9) R(`Acima do máximo por vez da bula: ${nfmt(lim.doseUn)} ${un(lim.doseUn)}.`);
    if (lim.doseMg && doseMg > lim.doseMg + 1e-6) R(`Acima do máximo por vez da bula: ${nfmt(lim.doseMg)} mg.`);
    if (dosesDia) {
      const diaUn = u * dosesDia, diaMg = doseMg * dosesDia;
      calc = isMcg ? `${nfmt(doseMg * 1000)} mcg por vez · ${nfmt(diaMg * 1000)} mcg por dia` : `${nfmt(Math.round(doseMg * 10) / 10)} mg por vez · ${nfmt(Math.round(diaMg))} mg por dia` + (kg ? ` (${nfmt(Math.round(diaMg / kg * 10) / 10)} mg/kg/dia)` : '');
      if (c.sn && c.h) calc += ` · se usar todas as ${dosesDia} doses`;
      if (lim.diaUn && diaUn > lim.diaUn + 1e-9) (lim.soft ? A : R)(`${nfmt(diaUn)} ${un(diaUn)} por dia: ${lim.soft ? 'fora do esquema' : 'acima do máximo'} da bula (${nfmt(lim.diaUn)}).`);
      if (lim.diaMg && diaMg > lim.diaMg + 1e-6) (lim.soft ? A : R)(`${nfmt(Math.round(diaMg))} mg por dia: ${lim.soft ? 'fora do esquema' : 'acima do máximo'} da bula (${nfmt(lim.diaMg)} mg).`);
      if (kg && lim.mgkgDia && diaMg / kg > lim.mgkgDia + 0.05) R(`Acima do teto da bula: ${nfmt(lim.mgkgDia)} mg/kg/dia.`);
      else if (kg && lim.usualMgkgDia && diaMg / kg > lim.usualMgkgDia * 1.05) A(`Acima da dose usual da bula (${nfmt(lim.usualMgkgDia)} mg/kg/dia).`);
      if (lim.usualDiaMg && diaMg > lim.usualDiaMg + 1e-6 && !(lim.diaMg && diaMg > lim.diaMg)) A(`Acima da faixa usual da bula (até ${nfmt(lim.usualDiaMg)} mg/dia).`);
      if (lim.totalMg && dias && !c.cont && diaMg * dias > lim.totalMg + 1e-6) R(`Tratamento total de ${nfmt(Math.round(diaMg * dias))} mg: acima do máximo da bula (${nfmt(lim.totalMg)} mg).`);
    } else if (c.freqTxt && lim.diaUn) calc = `No máximo ${lim.diaUn} ${un(lim.diaUn)} por dia (bula)`;
    if (lim.diasMax && c.dias > lim.diasMax) A(`Bula: no máximo ${lim.diasMax} dias de tratamento.`);
  }
  (res.info || []).forEach(A);
  // duplicidade e interações (receita atual + remédios que o paciente já usa no app)
  const q = D.queue.find(x => x.id === r.qid), meds = D.medications.filter(m => m.active && q && m.patient_name === q.patient_name);
  const outros = r.items.filter((it, i) => i !== r.editIx && !it.livre);
  if (outros.some(it => it.drug === b.id)) A(`${curto(b)} já está nesta receita.`);
  const usa = id => outros.some(it => it.drug === id) || meds.some(m => semAcento(m.name).includes(semAcento(curto(bulaBy(id))).split(' ')[0]));
  if (meds.some(m => semAcento(m.name).includes(semAcento(curto(b)).split(' ')[0]))) A(`O paciente já usa ${curto(b)} (lembretes do app).`);
  RX_INTER.forEach(x => { if ((x.a === b.id && usa(x.b)) || (x.b === b.id && usa(x.a))) A(x.txt); });
  if (!checks.some(k => k.l !== 'b') && u > 0 && (lim.doseUn || lim.doseMg || lim.diaUn || lim.diaMg)) checks.push({ l: 'g', t: 'Dentro da posologia da bula.' });

  // texto da receita
  const doseTxt = u > 0 ? `${nfmt(u)} ${unTxt(u, ap.f)}` : '___';
  const freq = c.freqTxt || (c.h === 0 ? 'em dose única' : c.h === 24 ? '1 vez ao dia' : c.h ? `de ${c.h} em ${c.h} horas` : '');
  const dur = c.h === 0 ? '' : c.cont ? ', uso contínuo' : c.dias ? (c.sn ? `, por até ${c.dias} dias` : `, por ${c.dias} ${c.dias === 1 ? 'dia' : 'dias'}`) : '';
  const maxTxt = c.sn && c.h ? ` (no máximo ${24 / c.h} vezes ao dia)` : c.freqTxt && lim.diaUn ? `. No máximo ${lim.diaUn} ${unTxt(lim.diaUn, ap.f)} por dia` : '';
  const linha = `${via === 'inalatória' ? 'Inalar' : 'Tomar'} ${doseTxt} por via ${via} ${freq}${c.sn ? ', ' + (c.cond || 'se necessário') : ''}${dur}${maxTxt}.${c.obs ? ' ' + c.obs : ''}`.replace(/\s+/g, ' ');
  // quantidade
  let qtdAuto;
  const tot = u > 0 && dosesDia && dias ? u * dosesDia * dias : null;
  if (ap.f === 'jato') qtdAuto = `${tot ? Math.max(1, Math.ceil(tot / ap.doses)) : 1} frasco (${ap.doses} doses)`;
  else if (ap.f === 'gt' || ap.f === 'ml') { const ml = tot ? (ap.f === 'gt' ? tot / ap.gtMl : tot) : 0, n = Math.max(1, Math.ceil(ml / ap.vol)); qtdAuto = `${n} ${n === 1 ? 'frasco' : 'frascos'} de ${nfmt(ap.vol)} mL`; }
  else qtdAuto = tot ? `${Math.ceil(tot)} ${unTxt(Math.ceil(tot), ap.f)}` : `1 caixa (${ap.cx} ${unTxt(ap.cx, ap.f)})`;
  return { drug: b.id, nome: b.nome, curto: curto(b), rotulo: `${curto(b)} ${conc(ap)}`.trim(), titulo: `${b.nome} ${conc(ap)} — ${formaTxt(ap)}`, apres: ap.txt, f: ap.f, via,
    dose: u, h: c.h, freqTxt: c.freqTxt, sn: !!c.sn, cond: c.cond, dias: c.dias, cont: !!c.cont, obs: c.obs, qtd: (c.qtd || '').trim() || qtdAuto, qtdAuto, linha, atm: !!b.atm,
    acima: over, calc, checks, over, err: res.err, needKg: res.needKg };
}

/* ---------- telas ---------- */
function rxItemHtml(it, i, edit) {
  return `<div class="rxi"><div class="row sp" style="align-items:flex-start;gap:8px"><div style="min-width:0"><b>${i + 1}. ${esc(it.titulo)}</b>${it.atm ? ' <span class="chip a xs">antibiótico</span>' : ''}${it.acima ? ' <span class="chip r xs">dose acima da bula</span>' : ''}</div><span class="rxq">${esc(it.qtd)}</span></div>
  <div class="rxln">${esc(it.linha)}</div>${edit ? `<div class="row" style="gap:14px;margin-top:6px"><button class="linkb2" data-a="rx-edit" data-v="${i}">Editar</button><button class="linkb2 r" data-a="rx-del" data-v="${i}">Remover</button></div>` : ''}</div>`;
}
function rxResults(r) {
  const l = bulaBusca(r.q);
  if (!l.length) return '<div class="muted sm" style="padding:8px 2px">Nenhum medicamento encontrado. Use “Outro medicamento”.</div>';
  return l.slice(0, 14).map(b => `<button class="rxr" data-a="rx-drug" data-v="${b.id}"><div style="min-width:0"><b>${esc(b.nome)}</b><div class="muted xs">${esc(b.ref)} · ${esc(b.classe)}</div></div>${b.atm ? '<span class="chip a xs">antibiótico</span>' : I('chev')}</button>`).join('');
}
function rxCalcHtml(r) {
  const it = rxBuild(r);
  return `${it.calc ? `<div class="rxcalc">${esc(it.calc)}</div>` : ''}${it.checks.map(k => `<div class="rxw ${k.l}">${esc(k.t)}</div>`).join('')}
  ${it.over && !it.err ? `<label class="rxok"><input type="checkbox" id="rx-ok" ${r.cur.ok ? 'checked' : ''}> Confirmo a dose fora da bula (justificar no prontuário)</label>` : ''}`;
}
function rxPrevHtml(r) { const it = rxBuild(r); return `<div class="muted xs" style="margin-bottom:4px">COMO VAI SAIR NA RECEITA</div><div class="row sp" style="gap:8px;align-items:flex-start"><b>${esc(it.titulo || '—')}</b><span class="rxq">${esc(it.qtd)}</span></div><div class="rxln">${esc(it.linha)}</div>`; }
function rxEditor(r) {
  const c = r.cur;
  if (c.livre) return `<div class="rxcard"><div class="row sp"><b>Outro medicamento</b><button class="linkb2" data-a="rx-back">Cancelar</button></div>
   <input class="field" id="rx-lnome" placeholder="Medicamento, concentração e forma" value="${esc(c.lnome || '')}">
   <textarea class="field" id="rx-llinha" rows="3" placeholder="Como usar (dose, via, horário, duração)">${esc(c.llinha || '')}</textarea>
   <input class="field" id="rx-qtd" placeholder="Quantidade (ex.: 1 caixa)" value="${esc(c.qtd || '')}">
   <div class="rxw a">Sem conferência automática da bula.</div>
   <button class="btn" data-a="rx-add">${r.editIx != null ? 'Salvar alteração' : 'Adicionar à receita'}</button></div>`;
  const b = bulaBy(c.drug), ap = apBy(b, c.ap), res = rxRes(r), kid = r.anos != null && r.anos < 12, aj = b.aj ? b.aj(rxCtx(r)) : null;
  return `<div class="rxcard">
  <div class="row sp" style="align-items:flex-start"><div style="min-width:0"><b style="font-size:16.5px">${esc(b.nome)}</b><div class="muted xs">${esc(b.ref)} · ${esc(b.classe)}</div></div><button class="linkb2" data-a="rx-back">Trocar</button></div>
  ${b.atm ? '<div class="rxw b">Antibiótico: sai numa receita separada, retida na farmácia (2 vias) e válida por 10 dias (RDC nº 471/2021).</div>' : ''}
  <div class="opts sm">${b.apres.map(a => `<button class="opt ${a.id === ap.id ? 'on' : ''}" data-a="rx-ap" data-v="${a.id}">${esc(a.txt)}</button>`).join('')}</div>
  <div class="bula"><div class="bh">${I('doc')}<b>Posologia da bula</b><a href="${bulaLink(b)}" target="_blank" rel="noopener">bula completa ↗</a></div>
   <div class="bl ${kid ? '' : 'on'}"><span>Adultos</span>${esc(b.txt.adulto)}</div>
   <div class="bl ${kid ? 'on' : ''}"><span>Crianças</span>${esc(b.txt.crianca)}</div>
   ${b.txt.contra ? `<div class="bl c"><span>Atenção</span>${esc(b.txt.contra)}</div>` : ''}
   ${res.faixa && !res.err ? `<div class="bap">${I('check')}<div><b>Para ${kid ? 'esta criança' : 'este paciente'}:</b> ${esc(res.faixa)}</div></div>` : ''}
   <div class="muted xs" style="margin-top:6px">Fonte: ${esc(b.fonte)}. Resumo para conferência.</div></div>
  ${res.err ? `<div class="rxw r">${esc(res.err)}</div>` : ''}
  ${res.needKg ? `<div class="rxw a">Informe o peso lá em cima para calcular a dose pela bula.</div>` : ''}
  ${res.err ? '' : `
  ${aj ? `<label class="rxaj"><span>Dose em ${esc(aj.label)}</span><input class="field" id="rx-aj" inputmode="decimal" value="${nfmt(c.aj || aj.padrao)}"><span class="muted xs">bula: ${nfmt(aj.min)} a ${nfmt(aj.max)}${aj.teto > aj.max ? ` · teto ${nfmt(aj.teto)}` : ''}</span></label>` : ''}
  <div id="rx-form" class="col" style="gap:10px">${rxForm(r)}</div>`}
  </div>`;
}
function rxForm(r) {
  const c = r.cur, b = bulaBy(c.drug), ap = apBy(b, c.ap), res = rxRes(r);
  const dosesCustom = c.dias && ![3, 5, 7, 10, 14].includes(c.dias) && !c.cont ? c.dias : '';
  if (res.err) return '';
  return `<div class="rxl">Dose por vez</div>
  <div class="row" style="gap:10px"><input class="field rxdose" id="rx-dose" inputmode="decimal" value="${c.dose != null ? nfmt(c.dose) : ''}" placeholder="—"><span class="rxun">${unTxt(c.dose != null ? c.dose : 2, ap.f)}</span>
   ${c.auto && res.sug ? '<span class="chip g xs">da bula</span>' : res.sug ? '<button class="linkb2" data-a="rx-bula">Voltar à dose da bula</button>' : ''}</div>
  <div class="rxl">Frequência</div>
  <div class="opts sm">${c.freqTxt ? `<button class="opt on" data-a="rx-h" data-v="keep">${esc(c.freqTxt)}</button>` : ''}${HS.map(([h, t]) => `<button class="opt ${!c.freqTxt && c.h === h ? 'on' : ''}" data-a="rx-h" data-v="${h}">${t}</button>`).join('')}</div>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="opt ${c.sn ? 'on' : ''}" data-a="rx-sn">${c.sn ? '✓ ' : ''}Se necessário</button>${c.sn ? `<input class="field" id="rx-cond" style="flex:1;min-width:140px" value="${esc(c.cond || '')}" placeholder="se dor ou febre">` : ''}</div>
  ${c.h !== 0 ? `<div class="rxl">Duração${b.atm ? ' <span class="r">*</span>' : ''}</div><div class="opts sm">${[3, 5, 7, 10, 14].map(n => `<button class="opt ${!c.cont && c.dias === n ? 'on' : ''}" data-a="rx-d" data-v="${n}">${n} dias</button>`).join('')}<button class="opt ${c.cont ? 'on' : ''}" data-a="rx-d" data-v="cont">Uso contínuo</button><input class="field rxdias" id="rx-dias" inputmode="numeric" placeholder="outro" value="${dosesCustom}"></div>` : ''}
  <div class="rxl">Orientação ao paciente</div><input class="field" id="rx-obs" value="${esc(c.obs || '')}" placeholder="Ex.: tomar após as refeições">
  <div class="rxl">Quantidade</div><input class="field" id="rx-qtd" value="${esc(c.qtd || '')}" placeholder="${esc(rxBuild(r).qtdAuto)}">
  <div id="rx-calc">${rxCalcHtml(r)}</div>
  <div class="rxprev" id="rx-prev">${rxPrevHtml(r)}</div>
  <button class="btn" data-a="rx-add" id="rx-addb">${r.editIx != null ? 'Salvar alteração' : 'Adicionar à receita'}</button>`;
}
function rxSheet() {
  const r = rxState(); if (!r) return '';
  const q = D.queue.find(x => x.id === r.qid), kid = r.anos != null && r.anos < 12;
  return `<div class="sheet-bg" data-a="sheet-bg" style="z-index:80"><div class="sheet rxs"><div class="grab"></div>
  <div class="row sp"><h2>Receita</h2><span class="chip">${r.items.length} ${r.items.length === 1 ? 'item' : 'itens'}</span></div>
  <div class="rxpt"><div style="flex:1;min-width:0"><b>${esc(q.patient_name)}</b><div class="muted xs" id="rx-sub">${rxSub(r)}</div></div>
   <label>Idade<input class="field" id="rx-anos" value="${r.anos != null ? esc(anosIn(r.anos)) : ''}" placeholder="anos"></label>
   <label>Peso (kg)<input class="field" id="rx-kg" inputmode="decimal" value="${r.kg ? nfmt(r.kg) : ''}" placeholder="kg"></label></div>
  <div id="rx-body">${rxBody(r)}</div></div></div>`;
}
const rxSub = r => (r.anos != null ? anosTxt(r.anos) : 'Adulto (idade não informada)') + (r.anos != null && r.anos < 12 ? ' · dose infantil' : '') + (r.kg ? ' · ' + nfmt(r.kg) + ' kg' : '');
function rxBody(r) {
  const kid = r.anos != null && r.anos < 12;
  return `
  ${kid && !r.kg ? '<div class="rxw a" style="margin-top:8px">Criança: informe o peso para a dose pela bula. Bebês: idade em meses, ex.: 8m.</div>' : ''}
  ${r.items.length ? `<div class="rxlist">${r.items.map((it, i) => rxItemHtml(it, i, !r.cur)).join('')}</div>` : ''}
  ${r.cur ? rxEditor(r) : `<input class="field" id="rx-q" style="margin-top:12px" placeholder="Buscar: nome, marca ou sintoma (ex.: febre)" value="${esc(r.q)}" autocomplete="off">
   <div id="rx-res" class="rxres">${rxResults(r)}</div>
   <button class="btn ghost sm2" data-a="rx-free" style="margin-top:8px">Outro medicamento (texto livre)</button>
   <button class="btn" data-a="d-issue" data-v="receita" style="margin-top:12px" ${r.items.length ? '' : 'disabled'}>Assinar e enviar ao paciente</button>
   <div class="muted xs" style="text-align:center;margin-top:8px;line-height:1.45">Posologias resumidas das bulas (ANVISA) para conferência; a dose é decisão do médico. Na versão real: assinatura ICP-Brasil.</div>`}`;
}
/* receita no app do paciente */
function rxDocHtml(d) {
  const atm = d.items.some(i => i.atm), vias = [...new Set(d.items.map(i => i.via || 'oral'))];
  let n = 0;
  return `${atm ? '<div class="rxatm">Receita de antimicrobiano · 2 vias (uma fica na farmácia) · válida por 10 dias</div>' : ''}
  ${vias.map(v => `<div class="xs muted" style="margin-top:12px;letter-spacing:.5px">USO ${esc(v.toUpperCase())}</div>${d.items.filter(i => (i.via || 'oral') === v).map(it => `<div class="rxi doc"><div class="row sp" style="gap:8px;align-items:flex-start"><b>${++n}. ${esc(it.titulo)}</b><span class="rxq">${esc(it.qtd)}</span></div><div class="rxln">${esc(it.linha)}</div></div>`).join('')}`).join('')}`;
}

/* ---------- ações ---------- */
function rxPaint() {
  const r = ui.d.rx; if (!r || !r.cur) return;
  const a = document.getElementById('rx-calc'), p = document.getElementById('rx-prev'), qd = document.getElementById('rx-qtd');
  if (a) a.innerHTML = rxCalcHtml(r);
  if (p) p.innerHTML = rxPrevHtml(r);
  if (qd && !r.cur.livre) qd.placeholder = rxBuild(r).qtdAuto;
  const un = document.querySelector('.rxun'); if (un && !r.cur.livre) { const b = bulaBy(r.cur.drug); un.textContent = unTxt(r.cur.dose != null ? r.cur.dose : 2, apBy(b, r.cur.ap).f); }
}
function rxInput(e) {
  const el = e.target, r = ui.d.rx; if (!r || !el.id || !el.id.startsWith('rx-')) return false;
  const k = el.id.slice(3), c = r.cur;
  if (k === 'ok') { if (c) c.ok = el.checked; return true; }
  if (e.type !== 'input') return true;
  if (k === 'q') { r.q = el.value; const box = document.getElementById('rx-res'); if (box) box.innerHTML = rxResults(r); return true; }
  if (k === 'anos' || k === 'kg') {
    if (k === 'anos') r.anos = anosParse(el.value);
    else { const v = numIn(el.value); r.kg = v && v > 0 && v < 300 ? v : null; }
    if (c && !c.livre && c.auto) { const b = bulaBy(c.drug); if (b.calc(rxCtx(r), apBy(b, c.ap)).err) c.ap = rxPickAp(r, b); c.aj = null; rxApply(r); }
    const s = document.getElementById('rx-sub'), body = document.getElementById('rx-body');
    if (s) s.innerHTML = rxSub(r);
    if (body) body.innerHTML = rxBody(r);          // o campo digitado fica fora: foco e teclado continuam
    return true;
  }
  if (!c) return true;
  if (k === 'aj') { c.aj = numIn(el.value); if (c.auto) rxApply(r); const f = document.getElementById('rx-form'); if (f) f.innerHTML = rxForm(r); return true; }
  if (k === 'dose') { c.dose = numIn(el.value); c.auto = false; }
  else if (k === 'dias') { const v = parseInt(el.value, 10); c.dias = v > 0 && v < 366 ? v : null; c.cont = false; document.querySelectorAll('[data-a="rx-d"].on').forEach(x => x.classList.remove('on')); }
  else if (k === 'lnome' || k === 'llinha' || k === 'cond' || k === 'obs' || k === 'qtd') c[k] = el.value;
  rxPaint(); return true;
}
function rxAct(a, d) {
  const r = rxState(); if (!r) return false;
  const c = r.cur;
  switch (a) {
    case 'rx-drug': { const b = bulaBy(d.v); if (!b) return true; r.cur = { drug: b.id, ap: rxPickAp(r, b), aj: null }; r.editIx = null; rxApply(r); break; }
    case 'rx-free': r.cur = { livre: true }; r.editIx = null; break;
    case 'rx-back': r.cur = null; r.editIx = null; break;
    case 'rx-ap': if (c) { c.ap = d.v; c.aj = null; rxApply(r); } break;
    case 'rx-bula': if (c) rxApply(r); break;
    case 'rx-h': if (c && d.v !== 'keep') { c.h = Number(d.v); c.freqTxt = null; if (c.h === 0) { c.dias = null; c.cont = false; } } break;
    case 'rx-sn': if (c) { c.sn = !c.sn; if (c.sn && !c.cond) c.cond = 'se necessário'; } break;
    case 'rx-d': if (c) { if (d.v === 'cont') { c.cont = !c.cont; if (c.cont) c.dias = null; } else { c.dias = Number(d.v); c.cont = false; } } break;
    case 'rx-edit': { const it = r.items[Number(d.v)]; if (!it) return true; r.editIx = Number(d.v);
      r.cur = it.livre ? { livre: true, lnome: it.nome, llinha: it.linha, qtd: it.qtd } : { drug: it.drug, ap: (bulaBy(it.drug).apres.find(x => x.txt === it.apres) || {}).id, dose: it.dose, h: it.h, freqTxt: it.freqTxt, sn: it.sn, cond: it.cond, dias: it.dias, cont: it.cont, obs: it.obs, qtd: it.qtd === it.qtdAuto ? '' : it.qtd, auto: false, ok: it.acima };
      break; }
    case 'rx-del': r.items.splice(Number(d.v), 1); break;
    case 'rx-add': {
      if (!c) return true;
      const it = rxBuild(r), msg = t => { localToast('d', t); render(); return true; };
      if (c.livre) { if (!it.nome.trim() || !it.linha.trim()) return msg('Escreva o medicamento e como usar.'); }
      else {
        const b = bulaBy(c.drug);
        if (it.err) return msg(it.err);
        if (!(c.dose > 0)) return msg(it.needKg ? 'Informe o peso para calcular a dose.' : 'Informe a dose.');
        if (!c.freqTxt && c.h == null) return msg('Escolha a frequência.');
        if (b.atm && c.h !== 0 && !c.dias && !c.cont) return msg('Antibiótico: escolha a duração do tratamento.');
        if (it.over && !c.ok) return msg('Dose fora da bula: marque a confirmação para continuar.');
      }
      ['calc', 'checks', 'over', 'err', 'needKg'].forEach(x => delete it[x]);
      if (r.editIx != null) r.items[r.editIx] = it; else r.items.push(it);
      r.cur = null; r.editIx = null; r.q = ''; localToast('d', it.curto + ' na receita.');
      break;
    }
    default: return false;
  }
  render(); return true;
}
function rxIssue() {
  const r = rxState(), q = r && D.queue.find(x => x.id === r.qid); if (!q) return;
  if (r.cur) { localToast('d', 'Termine ou cancele o medicamento em edição.'); render(); return; }
  if (!r.items.length) { localToast('d', 'Adicione pelo menos um medicamento.'); render(); return; }
  const doc = curDoc().name;
  [r.items.filter(i => !i.atm), r.items.filter(i => i.atm)].forEach((g, gi) => {
    if (!g.length) return;
    const body = (gi ? 'RECEITA DE ANTIMICROBIANO — 2 vias, válida por 10 dias (RDC 471/2021)\n' : '') + g.map((it, i) => `${i + 1}. ${it.titulo} — ${it.qtd}\n${it.linha}`).join('\n');
    put('medup_documents', { id: newId(), queue_id: q.id, patient_name: q.patient_name, type: 'Receita', title: ((gi ? 'Receita de antimicrobiano — ' : 'Receita — ') + g.map(i => i.curto).join(', ')).slice(0, 120), body: body.slice(0, 6000), items: g, issued_by: doc });
  });
  const n = r.items.length, atm = r.items.some(i => i.atm) && r.items.some(i => !i.atm);
  ui.d.sheet = null; ui.d.rx = null;
  notify('p', 'Receita emitida por ' + doc); log('Receita emitida — ' + q.patient_name + ' (' + n + (n === 1 ? ' item' : ' itens') + ')');
  localToast('d', atm ? 'Enviado: receita comum + receita do antibiótico.' : 'Receita enviada ao paciente.'); render();
}
