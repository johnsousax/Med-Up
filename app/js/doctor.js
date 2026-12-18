/* MedUp — app do médico (fila do plantão, atendimento, agenda completa, prontuário, visitas, ganhos) */
'use strict';

const curDoc = () => docById(ui.d.docId) || refDoc();
function dTabs() {
  const T = [['home', 'Início', 'home'], ['agenda', 'Agenda', 'cal'], ['pront', 'Pacientes', 'doc'], ['visitas', 'Visitas', 'house'], ['ganhos', 'Ganhos', 'wallet']];
  return `<div class="tabbar">${T.map(([k, t, ic]) => `<button data-a="d-tab" data-v="${k}" class="${ui.d.tab === k ? 'on' : ''}">${I(ic)}${t}</button>`).join('')}</div>`;
}
const myShiftNow = d => D.shifts.find(s => s.doctor_id === d.id && Date.parse(s.starts_at) <= Date.now() && Date.parse(s.ends_at) > Date.now());
const apptsOf = (d, day) => D.appointments.filter(a => a.doctor_id === d.id && ymd(a.starts_at) === day).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

function sDHome() {
  const d = curDoc(), t = today();
  const aguard = D.queue.filter(q => q.status === 'aguardando' && qLive(q)), emc = D.queue.filter(q => q.status === 'em_consulta' && qLive(q));
  const done = D.queue.filter(q => q.status === 'finalizada' && q.doctor_name === d.name && ymd(q.ended_at || q.created_at) === t).length + apptsOf(d, t).filter(a => a.status === 'realizada').length;
  const ap = apptsOf(d, t).filter(a => a.status !== 'cancelada'), sh = myShiftNow(d);
  return `<div class="body"><div class="pad" style="padding-top:6px">
 <div class="row sp"><button class="row" data-a="d-sheet" data-v="who" style="text-align:left"><div class="av" style="width:48px;height:48px">${DOC_AV}</div><div><div class="muted sm">${brHour() < 12 ? 'Bom dia' : brHour() < 18 ? 'Boa tarde' : 'Boa noite'},</div><h2 style="font-size:20px">${esc(d.name)}</h2></div></button>
 <button data-a="d-avail" class="chip ${d.online ? 'g' : 'r'}" style="padding:9px 14px">${d.online ? '<span class="live"></span> Disponível' : 'Em pausa'}</button></div>
 ${sh ? `<div class="card row sm" style="margin-top:12px;background:var(--mist);border:0"><span class="live"></span><span style="flex:1">De plantão até ${hm(sh.ends_at)}</span></div>` : ''}
 <div class="grid2" style="margin-top:14px"><div class="card"><div class="muted xs">ATENDIMENTOS HOJE</div><div class="big2">${done}</div></div><div class="card"><div class="muted xs">NA FILA DO PLANTÃO</div><div class="big2">${aguard.length}</div></div></div>
 <h3 style="margin-top:20px">Fila do plantão</h3>
 <div class="col" style="margin-top:10px;gap:10px">
 ${aguard.map(q => `<div class="card"><div class="row sp"><div><h3>${esc(q.patient_name)}</h3><div class="muted sm">${esc(q.symptom)} · ${esc(q.since_label)} · há ${mmss(Date.now() - Date.parse(q.created_at))}</div></div><span class="chip a">Aguardando</span></div><button class="btn sm2" style="width:100%;margin-top:12px" data-a="d-accept" data-id="${q.id}">${I('video')}Atender agora</button></div>`).join('')}
 ${emc.map(q => `<div class="card"><div class="row sp"><div><h3>${esc(q.patient_name)}</h3><div class="muted sm">${esc(q.symptom)} · com ${esc(q.doctor_name || '')}</div></div><span class="chip g">Em consulta</span></div><button class="btn green sm2" style="width:100%;margin-top:12px" data-a="d-join" data-id="${q.id}">Entrar na chamada</button></div>`).join('')}
 ${!aguard.length && !emc.length ? `<div class="card muted" style="text-align:center;padding:22px">Nenhum paciente aguardando.<br><span class="xs">Peça pelo app do paciente: Plantão 24h.</span></div>` : ''}
 </div>
 <div class="row sp" style="margin-top:20px"><h3>Agenda de hoje</h3><button class="muted sm" data-a="d-tab" data-v="agenda">Ver agenda ${I('chev')}</button></div>
 <div class="col" style="margin-top:10px;gap:10px">
 ${ap.map(a => `<div class="card row ${a.status === 'realizada' ? 'dim' : ''}"><span class="mono sm">${hm(a.starts_at)}</span><div style="flex:1;min-width:0">${esc(KIND[a.kind].n)} · ${esc(a.patient_name)}</div><span class="chip ${APPT_ST[a.status][1]}">${APPT_ST[a.status][0]}</span></div>`).join('') || '<div class="card muted sm" style="text-align:center">Sem consultas hoje.</div>'}
 </div></div></div>${dTabs()}`;
}

/* ---------- atendimento ---------- */
function patientPanel(name) {
  const meds = D.medications.filter(m => m.active && m.patient_name === name);
  const hl = D.health.filter(h => h.patient_name === name).slice(-3).reverse();
  if (!meds.length && !hl.length) return '';
  const ad = meds.length ? adherence(7, meds) : null;
  return `<div class="ppanel"><div class="xs" style="color:#a8b6e4;margin-bottom:6px">REMÉDIOS EM USO (ASSISTENTE DO PACIENTE)</div>
  ${meds.map(m => `<div class="sm">${esc(m.name)} ${esc(m.dose || '')} · ${(m.times || []).join(', ')}</div>`).join('')}
  ${ad != null ? `<div class="sm" style="margin-top:4px;color:${ad >= 80 ? '#9fe3c6' : '#ffd38a'}">Adesão 7 dias: ${ad}%</div>` : ''}
  ${hl.length ? `<div class="xs" style="color:#a8b6e4;margin:8px 0 4px">DIÁRIO</div>${hl.map(h => `<div class="sm">${{ pressao: 'Pressão', glicemia: 'Glicemia', peso: 'Peso', sintoma: 'Sintoma' }[h.kind]} ${esc(h.value)} · ${ago(h.logged_at)}</div>`).join('')}` : ''}</div>`;
}
function sDCall() {
  const q = D.queue.find(x => x.id === ui.d.callId); if (!q) return sDHome();
  const iss = D.documents.filter(d => d.queue_id === q.id);
  return `<div class="call dc"><div class="stat"><span class="row" style="gap:8px"><span class="live"></span>${esc(q.patient_name)}</span><span class="mono" data-since="${Date.parse(q.started_at || q.created_at)}">00:00</span></div>
 ${videoStage('d', q.patient_name, `<div class="bigav" style="width:84px;height:84px;background:linear-gradient(160deg,#394a7a,#222c4a);display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:700">${esc(q.patient_name[0])}</div>`)}
 <div style="text-align:center;padding:0 16px 10px;color:#b9c7f3;font-size:14px">${esc(q.symptom)} · ${esc(q.since_label)}</div>
 ${patientPanel(q.patient_name)}
 <div class="notes"><div class="xs" style="color:#a8b6e4;margin-bottom:4px">PRONTUÁRIO (QUEIXA, EXAME, CONDUTA)</div><textarea id="dnotes" placeholder="Anamnese, conduta…">${esc(q.notes || '')}</textarea></div>
 <div class="row" style="padding:0 16px 12px;gap:10px"><button class="btn sm2 glass" data-a="d-sheet" data-v="receita">${I('pill')}Receita</button><button class="btn sm2 glass" data-a="d-sheet" data-v="atestado">${I('doc')}Atestado</button></div>
 ${iss.length ? `<div style="padding:0 16px 8px;color:#9fe3c6;font-size:13px">${iss.map(d => '✓ ' + esc(d.type) + ' emitido').join(' · ')}</div>` : ''}
 <div class="ctrls"><button data-a="ctl" data-v="mic" class="${ui.d.mic === false ? 'off' : ''}" aria-label="Microfone">${I(ui.d.mic === false ? 'mic-off' : 'mic')}</button><button data-a="ctl" data-v="cam" class="${ui.d.cam === false ? 'off' : ''}" aria-label="Câmera">${I(ui.d.cam === false ? 'cam-off' : 'video')}</button><button data-a="rtc-retry" aria-label="Reconectar vídeo">${I('phone')}</button><button class="end" data-a="d-end" aria-label="Encerrar">${I('end')}</button></div></div>`;
}

/* ---------- agenda do médico ---------- */
function agItemsDay(d, day) {
  const items = [];
  D.shifts.filter(s => s.doctor_id === d.id && (ymd(s.starts_at) === day || ymd(s.ends_at) === day && hm(s.ends_at) !== '00:00'))
    .forEach(s => items.push({ t: ymd(s.starts_at) === day ? hm(s.starts_at) : '00:00', html: `<div class="agi shift"><span class="mono sm">${ymd(s.starts_at) === day ? hm(s.starts_at) : '00:00'}</span><div style="flex:1"><b>Plantão 24h</b><div class="muted xs">${hm(s.starts_at)}–${hm(s.ends_at)}${s.status === 'troca_pedida' ? ' · troca pedida' : ''}</div></div>${I('clock')}</div>` }));
  D.exceptions.filter(e => e.doctor_id === d.id && e.day === day).forEach(e => items.push({ t: e.start_time || '00:00', html: `<div class="agi off"><span class="mono sm">${e.start_time || 'Dia'}</span><div style="flex:1"><b>Folga</b><div class="muted xs">${esc(e.reason || '')}${e.start_time ? ' · ' + e.start_time + '–' + e.end_time : ' · dia inteiro'}</div></div></div>` }));
  apptsOf(d, day).forEach(a => {
    const st = APPT_ST[a.status], open = ['agendada', 'confirmada'].includes(a.status);
    items.push({ t: hm(a.starts_at), html: `<div class="agi ${a.status}"><span class="mono sm">${hm(a.starts_at)}</span><div style="flex:1;min-width:0"><b>${esc(a.patient_name)}</b><div class="muted xs">${esc(KIND[a.kind].n)} · ${a.duration_min} min</div>
     ${open ? `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm2" data-a="ag-done" data-id="${a.id}">Atendido</button><button class="btn ghost sm2" data-a="ag-noshow" data-id="${a.id}">Faltou</button></div>` : ''}</div><span class="chip ${st[1]}">${st[0]}</span></div>` });
  });
  return items.sort((a, b) => toMin(a.t) - toMin(b.t));
}
function sDAgenda() {
  const d = curDoc(), seg = ui.d.agSeg || 'dia', day = ui.d.agDay || today();
  const kindsOf = [...new Set(D.rules.filter(r => r.doctor_id === d.id).map(r => r.kind))];
  let inner = '';
  if (seg === 'dia') {
    const items = agItemsDay(d, day), free = kindsOf.length ? freeSlots(d, day, kindsOf) : [];
    inner = `<div class="row sp" style="margin-top:14px"><button class="navb" data-a="ag-day" data-v="-1" aria-label="Dia anterior">${I('back')}</button><b>${dayLabel(day)}${day === today() ? ', ' + ddmm(new Date()) : ''}</b><button class="navb" data-a="ag-day" data-v="1" aria-label="Próximo dia">${I('chev')}</button></div>
    <div class="col" style="margin-top:12px;gap:8px">${items.map(i => i.html).join('') || '<div class="card muted sm" style="text-align:center">Nada marcado neste dia.</div>'}</div>
    ${free.length ? `<div class="card sm" style="margin-top:12px"><b>${free.length} horários livres</b><div class="muted xs" style="margin-top:4px;line-height:1.6">${free.slice(0, 12).map(f => f.t).join(' · ')}${free.length > 12 ? ' …' : ''}</div><div class="muted xs" style="margin-top:6px">Os pacientes só veem esses horários na hora de agendar.</div></div>` : ''}`;
  } else if (seg === 'semana') {
    inner = `<div class="col" style="margin-top:14px;gap:8px">${[0, 1, 2, 3, 4, 5, 6].map(i => {
      const dd = ymd(addDays(new Date(), i)), ap = apptsOf(d, dd).filter(a => a.status !== 'cancelada'), sh = D.shifts.filter(s => s.doctor_id === d.id && ymd(s.starts_at) === dd), off = D.exceptions.some(e => e.doctor_id === d.id && e.day === dd && !e.start_time);
      const fr = kindsOf.length ? freeSlots(d, dd, kindsOf).length : 0;
      return `<button class="card tap row wkrow" data-a="ag-pick" data-v="${dd}"><div style="width:74px"><b>${dayLabel(dd)}</b></div><div style="flex:1" class="sm">${off ? '<span class="chip a">Folga</span>' : `${ap.length} consulta${ap.length === 1 ? '' : 's'}${sh.length ? ' · plantão ' + sh.map(s => hm(s.starts_at) + '–' + hm(s.ends_at)).join(', ') : ''}<div class="muted xs">${fr} horários livres</div>`}</div>${I('chev')}</button>`; }).join('')}</div>`;
  } else if (seg === 'horarios') {
    const order = [1, 2, 3, 4, 5, 6, 0], exs = D.exceptions.filter(e => e.doctor_id === d.id && e.day >= today()).sort((a, b) => a.day.localeCompare(b.day));
    inner = `<p class="muted sm" style="margin-top:14px;line-height:1.45">Sua semana padrão. A agenda dos pacientes é montada a partir daqui.</p>
    <div class="col" style="margin-top:10px;gap:8px">${order.map(w => { const rs = D.rules.filter(r => r.doctor_id === d.id && r.weekday === w).sort((a, b) => toMin(a.start_time) - toMin(b.start_time));
      return `<div class="card wkd"><b>${DOWL[w]}</b><div class="rchips">${rs.map(r => `<span class="rchip k-${r.kind}">${r.start_time}–${r.end_time} · ${KIND[r.kind].n}<button data-a="rule-del" data-id="${r.id}" aria-label="Remover">${I('x')}</button></span>`).join('') || '<span class="muted xs">Sem atendimento</span>'}</div></div>`; }).join('')}</div>
    <button class="btn sm2" style="margin-top:12px;width:100%" data-a="d-sheet" data-v="rule">${I('plus')}Adicionar horário</button>
    <div class="card sm" style="margin-top:12px;background:var(--mist);border:0;line-height:1.5"><b>Duração de cada tipo</b><br>${Object.values(KIND).map(k => k.n + ' ' + k.dur + ' min').join(' · ')}</div>
    <h3 style="margin-top:18px">Folgas e bloqueios</h3>
    <div class="col" style="margin-top:10px;gap:8px">${exs.map(e => `<div class="card row sm"><div style="flex:1"><b>${dayLabel(e.day)}</b> · ${e.start_time ? e.start_time + '–' + e.end_time : 'dia inteiro'}<div class="muted xs">${esc(e.reason || '')}</div></div><button class="muted" data-a="exc-del" data-id="${e.id}" aria-label="Remover">${I('x')}</button></div>`).join('') || '<div class="muted sm">Nenhuma folga marcada.</div>'}</div>
    <button class="btn ghost sm2" style="margin-top:10px;width:100%" data-a="d-sheet" data-v="exc">${I('plus')}Marcar folga ou bloqueio</button>`;
  } else {
    const now = Date.now(), mine = D.shifts.filter(s => s.doctor_id === d.id && Date.parse(s.ends_at) > now);
    const open = D.shifts.filter(s => Date.parse(s.ends_at) > now && (s.status === 'descoberto' || (s.status === 'troca_pedida' && s.doctor_id !== d.id)));
    const canTake = ['plantao', 'referencia'].includes(d.role);
    inner = `<h3 style="margin-top:14px">Meus plantões</h3><div class="col" style="margin-top:10px;gap:8px">${mine.map(s => `<div class="card"><div class="row sp"><div><b>${dayLabel(s.starts_at)}</b><div class="muted sm">${hm(s.starts_at)}–${hm(s.ends_at)}</div></div><span class="chip ${s.status === 'troca_pedida' ? 'a' : 'g'}">${s.status === 'troca_pedida' ? 'Troca pedida' : 'Escalado'}</span></div>
      <button class="btn ghost sm2" style="width:100%;margin-top:10px" data-a="shift-swap" data-id="${s.id}">${s.status === 'troca_pedida' ? 'Cancelar pedido de troca' : 'Pedir troca'}</button></div>`).join('') || '<div class="card muted sm" style="text-align:center">Nenhum plantão nos próximos dias.</div>'}</div>
    <h3 style="margin-top:18px">Turnos abertos</h3><div class="col" style="margin-top:10px;gap:8px">${open.map(s => { const o = docById(s.doctor_id); return `<div class="card row"><div style="flex:1"><b>${dayLabel(s.starts_at)} · ${hm(s.starts_at)}–${hm(s.ends_at)}</b><div class="muted xs">${s.status === 'descoberto' ? 'Sem médico' : 'Troca pedida por ' + esc(o ? o.name : '')}</div></div>${canTake ? `<button class="btn sm2" data-a="shift-take" data-id="${s.id}">Assumir</button>` : ''}</div>`; }).join('') || '<div class="muted sm">Nenhum turno aberto.</div>'}</div>
    ${!canTake ? '<p class="muted xs" style="margin-top:10px">Só médicos da escala do plantão assumem turnos.</p>' : ''}`;
  }
  return `<div class="body"><div class="pad" style="padding-top:6px">
 <div class="row sp"><h2>Agenda</h2><button class="chip" data-a="d-sheet" data-v="who">${esc(d.name.split(' ').slice(0, 2).join(' '))} ▾</button></div>
 <div class="seg2">${[['dia', 'Dia'], ['semana', 'Semana'], ['horarios', 'Horários'], ['plantoes', 'Plantões']].map(([k, t]) => `<button class="${seg === k ? 'on' : ''}" data-a="ag-seg" data-v="${k}">${t}</button>`).join('')}</div>
 ${inner}</div></div>${dTabs()}`;
}

/* ---------- pacientes, visitas, ganhos ---------- */
function sDPront() {
  const fin = D.queue.filter(q => q.status === 'finalizada').slice().reverse();
  const names = [...new Set([me().name].concat(fin.map(q => q.patient_name)))];
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Pacientes</h2><p class="muted sm" style="margin-top:4px">Prontuário e acompanhamento (dados fictícios).</p>
 <div class="col" style="margin-top:16px;gap:10px">
 ${names.map(n => { const qs = fin.filter(q => q.patient_name === n), meds = D.medications.filter(m => m.active && m.patient_name === n), ad = meds.length ? adherence(7, meds) : null;
    return `<div class="card"><div class="row sp"><h3>${esc(n)}</h3>${ad != null ? `<span class="chip ${ad >= 80 ? 'g' : 'a'}">Adesão ${ad}%</span>` : ''}</div>
    ${meds.length ? `<div class="muted sm" style="margin-top:4px">${meds.map(m => esc(m.name) + ' ' + esc(m.dose || '')).join(' · ')}</div>` : ''}
    ${qs.map(q => `<div class="sm" style="margin-top:8px;padding:10px;border-radius:12px;background:var(--mist)"><b>${ddmm(q.created_at)}</b> · ${esc(q.symptom)}${q.notes ? '<br>' + esc(q.notes) : ''}${q.rating ? '<br><span class="muted xs">Avaliação ' + '★'.repeat(q.rating) + '</span>' : ''}</div>`).join('')}</div>`; }).join('')}
 </div></div></div>${dTabs()}`;
}
function sDVisitas() {
  const vs = D.visits.filter(v => v.status !== 'cancelada');
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Visitas em casa</h2>
 <div class="col" style="margin-top:16px;gap:12px">
 ${vs.map(v => `<div class="card"><div class="row sp"><h3>${esc(v.patient_name)}</h3><span class="chip ${v.status === 'concluida' ? 'g' : v.status === 'agendada' ? '' : 'a'}">${VIS_ST[v.status]}</span></div>
 <div class="muted sm" style="margin-top:4px">${esc(v.address)}</div><div class="muted sm">${esc(v.day_label)}, ${esc(v.time_label)} · ${esc(v.reason)} · ${esc(v.doctor_name || '')}</div>
 ${VIS_NEXT[v.status] ? `<button class="btn sm2" style="width:100%;margin-top:12px" data-a="adv-visit" data-id="${v.id}">${{ agendada: 'Sair para a visita', a_caminho: 'Cheguei — iniciar atendimento', em_atendimento: 'Concluir visita' }[v.status]}</button>` : ''}</div>`).join('') || '<div class="card muted" style="text-align:center">Nenhuma visita.</div>'}
 </div></div></div>${dTabs()}`;
}
function sDGanhos() {
  const d = curDoc(), m = ym(Date.now());
  const pl = 180 + D.queue.filter(q => q.status === 'finalizada' && q.doctor_name === d.name).length;
  const ap = 64 + D.appointments.filter(a => a.doctor_id === d.id && a.status === 'realizada' && ym(a.starts_at) === m).length;
  const vi = 22 + D.visits.filter(v => v.status === 'concluida').length;
  const tot = pl * 45 + ap * 70 + vi * 250;
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Ganhos</h2><p class="muted sm" style="margin-top:4px">Valores ilustrativos do mês. Repasse via Pix todo dia 5.</p>
 <div class="hero" style="margin-top:16px"><div style="font-size:12px;opacity:.8">ESTIMADO NO MÊS</div><div style="font-size:34px;font-weight:700;letter-spacing:-1.2px;margin-top:4px">${money0(tot)}</div></div>
 <div class="col" style="margin-top:14px;gap:10px">
 ${[['Plantão', pl, 'atendimentos', pl * 45], ['Consultas agendadas', ap, 'consultas', ap * 70], ['Visitas em casa', vi, 'visitas', vi * 250]].map(r => `<div class="card row sp"><div><h3>${r[0]}</h3><div class="muted sm">${r[1]} ${r[2]}</div></div><b>${money0(r[3])}</b></div>`).join('')}
 </div></div></div>${dTabs()}`;
}

function dSheet() {
  const s = ui.d.sheet; if (!s) return '';
  const wrap = (h, inner) => `<div class="sheet-bg" data-a="sheet-bg" style="z-index:80"><div class="sheet"><div class="grab"></div><h2>${h}</h2><div class="col" style="margin-top:14px">${inner}</div></div></div>`;
  if (s === 'receita') return rxSheet();
  if (s === 'atestado') return wrap('Novo atestado', `<input class="field" id="fdias" placeholder="Dias de repouso" value="1" inputmode="numeric"><button class="btn" data-a="d-issue" data-v="atestado">Assinar e enviar ao paciente</button>`);
  if (s === 'rule') return wrap('Adicionar horário', `<select class="field" id="r-wd">${[1, 2, 3, 4, 5, 6, 0].map(w => `<option value="${w}">${DOWL[w]}</option>`).join('')}</select><div class="grid2"><input class="field" id="r-s" type="time" value="08:00"><input class="field" id="r-e" type="time" value="12:00"></div><select class="field" id="r-k">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${curDoc().role === 'especialista' && k === 'especialista' ? 'selected' : ''}>${v.n} (${v.dur} min)</option>`).join('')}</select><button class="btn" data-a="rule-save">Salvar horário</button>`);
  if (s === 'exc') return wrap('Folga ou bloqueio', `<input class="field" id="x-d" type="date" value="${ymd(addDays(new Date(), 1))}"><label class="lbl row" style="gap:8px"><input type="checkbox" id="x-all" checked> Dia inteiro</label><div class="grid2"><input class="field" id="x-s" type="time" value="14:00"><input class="field" id="x-e" type="time" value="16:00"></div><input class="field" id="x-r" placeholder="Motivo (ex.: congresso)"><button class="btn" data-a="exc-save">Salvar</button>`);
  if (s === 'who') return wrap('Entrar como (demonstração)', D.doctors.filter(d => d.status === 'ativo').map(d => `<button class="card tap row" data-a="d-as" data-id="${d.id}" style="text-align:left"><div style="flex:1"><b>${esc(d.name)}</b><div class="muted xs">${esc(d.specialty)} · ${{ referencia: 'médico de referência', plantao: 'plantão 24h', especialista: 'especialista', visitas: 'visitas em casa' }[d.role]}</div></div>${d.id === curDoc().id ? I('check') : ''}</button>`).join(''));
  return '';
}
function viewD() {
  const d = ui.d; let inner;
  if (d.s === 'call') { const q = D.queue.find(x => x.id === d.callId); if (!q || q.status === 'finalizada') { d.s = 'home'; d.callId = null; ss.set('medup-dcall', null); } }
  if (d.pendingQ && d.s !== 'call') {   // veio pelo link (ou recarregou no meio da chamada)
    const q = D.queue.find(x => x.id === d.pendingQ), viva = qLive(q);
    if (viva) inner = sDIncoming(q);
    else if (!q && !(NET.synced > ui.bootAt)) inner = sDIncoming(null);
    else { d.pendingQ = null; ss.set('medup-dcall', null); localToast('d', q ? 'Essa chamada já terminou.' : 'Chamada não encontrada nesta demonstração.'); }
  }
  if (!inner && d.s === 'call') inner = sDCall();
  if (!inner) inner = d.tab === 'agenda' ? sDAgenda() : d.tab === 'pront' ? sDPront() : d.tab === 'visitas' ? sDVisitas() : d.tab === 'ganhos' ? sDGanhos() : sDHome();
  return phone(inner, toastHtml('d') + dSheet());
}

/* chamada recebida: aberta pelo link do médico ou ao voltar para a aba */
function sDIncoming(q) {
  if (!q) return `<div class="call inc"><div class="incw"><div class="spin"></div><h2 style="font-size:20px">Abrindo a chamada…</h2></div></div>`;
  const ua = navigator.userAgent, em = q.status === 'em_consulta', inApp = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const link = isMember() ? location.origin + '/?v=medico&q=' + q.id : shareLink('&v=medico&q=' + q.id);   // médico convidado não tem a chave
  const sair = !(inApp || !rtcSupported()) ? '' : ios ? `<a class="incopen" href="${esc('x-safari-' + link)}">Abrir no Safari</a>`
    : android ? `<a class="incopen" href="${esc('intent://' + link.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end')}">Abrir no Chrome</a>` : '';
  return `<div class="call inc"><div class="incw">
   <div class="incl">${em ? 'Consulta em andamento' : 'Chamada do plantão 24h'}</div>
   <div class="incav">${esc(q.patient_name[0])}</div>
   <h2 style="font-size:27px">${esc(q.patient_name)}</h2>
   <div style="color:#b9c7f3">${esc(q.symptom)} · ${esc(q.since_label)}</div>
   ${em && q.auto ? '<div class="incn">Estava em atendimento simulado. Ao entrar, o vídeo de verdade começa.</div>' : ''}
   ${inApp ? '<div class="incn w">Você abriu dentro de outro app. Para câmera e microfone, toque em ⋯ e escolha “Abrir no navegador”.</div>' : !rtcSupported() ? '<div class="incn w">Este navegador não faz videochamada. Abra o link no Chrome ou no Safari.</div>' : ''}${sair}
  </div>
  <div class="incb"><button class="no" data-a="d-later">${I('end')}<span>Agora não</span></button><button class="yes" data-a="${em ? 'd-join' : 'd-accept'}" data-id="${q.id}">${I('video')}<span>${em ? 'Entrar' : 'Atender'}</span></button></div></div>`;
}
