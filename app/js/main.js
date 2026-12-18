/* MedUp — casca do app: estado da tela, render, sincronização, alarme de remédio e ações */
'use strict';

const qs0 = new URLSearchParams(location.search);
const ui = {
  role: { paciente: 'p', medico: 'd', gestao: 'a' }[qs0.get('v')] || sessionStorage.getItem('medup-role') || 'p',
  p: { s: 'welcome', tab: 'home', prev: [], sel: null, tri: { who: null, syms: [], other: '', since: 'Hoje' }, book: {}, vis: { day: null, time: null, why: null, addr: 'Rua das Palmeiras, 120 — Renascença' }, curQ: null, curV: null, curDoc: null, curVid: null, paying: false, sheet: null, medForm: null, medQueue: [], alarm: null, typing: false },
  d: { s: 'home', tab: 'home', callId: null, sheet: null, docId: null, agSeg: 'dia', agDay: null },
  a: { tab: 'visao', sheet: null },
  seenNotif: null, toast: null, alerted: {}, booted: false
};
try { ui.d.docId = localStorage.getItem('medup-doc'); } catch (e) {}
const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} } };
ui.bootAt = Date.now();
if (isMember()) ui.role = AUTH && AUTH.role === 'gestao' ? (qs0.get('v') === 'medico' ? 'd' : (ui.role === 'd' ? 'd' : 'a')) : 'd';
const roleOk = r => !isMember() || (AUTH && AUTH.role === 'gestao' ? r !== 'p' : r === 'd');
(function linkDaChamada() {   // link do médico: ?w=…&v=medico&q=<chamada> abre direto na tela de chamada recebida
  const q = qs0.get('q');
  if (q && UUIDRE.test(q)) { ss.set('medup-dcall', q); const u = new URL(location.href); u.searchParams.delete('q'); history.replaceState(null, '', u); }
  if (qs0.get('c') || PATH_C) { const u = new URL(location.href); u.searchParams.delete('c'); if (PATH_C) u.pathname = '/'; history.replaceState(null, '', u); }   // convite fica só na memória da aba
  ui.d.pendingQ = ss.get('medup-dcall');
  ui.p.restoreQ = ss.get('medup-pcall');
})();
const timers = {};

/* ---------- casca ---------- */
function netLine() {
  if (!D) return '<span class="netl">Conectando ao banco…</span>';
  if (!NET.online) return '<span class="netl off">● Sem conexão com o banco. As mudanças ficam guardadas e são enviadas quando voltar.</span>';
  return `<span class="netl ok">● Dados salvos no banco${NET.pending.length || NET.busy ? ' · enviando…' : ' · sincronizado'}</span>`;
}
function side() {
  if (isMember()) return sideMember();
  const R = (k, t, s, ic) => `<button data-a="role" data-v="${k}" class="${ui.role === k ? 'on' : ''}">${I(ic)}<span>${t}<small>${s}</small></span></button>`;
  return `<div class="brand"><svg viewBox="0 0 120 120"><use href="#mark"/></svg><div><span class="wm">med<b>up</b></span><small>Protótipo funcional</small></div></div>
 <div class="seg">${R('p', 'App do paciente', 'Plantão, remédios, consultas, visita', 'user')}${R('d', 'App do médico', 'Fila, agenda, prontuário', 'steth')}${R('a', 'Painel de gestão', 'Assinantes, escala, conteúdo', 'chart')}</div>
 <div class="hint"><b>Roteiro de 2 minutos</b><br>1. No paciente, assine um plano.<br>2. Em <b>Remédios</b>, toque em Testar alarme e fale com o assistente.<br>3. Peça o <b>Plantão 24h</b> e atenda pelo app do médico.<br>4. No médico, abra <b>Agenda</b>: horários, folgas e plantões.<br>5. Na gestão, veja <b>Escala</b> e <b>Vídeo do dia</b>.<br><br>
 <button class="btn ghost sm2" data-a="newwin" style="width:100%">Abrir app do médico em outra janela</button>
 <button class="btn ghost sm2" data-a="share" style="width:100%;margin-top:8px">Copiar link desta demonstração</button></div>
 ${netLine()}
 <button class="reset" data-a="reset">Reiniciar demonstração</button>
 <div class="foot">Protótipo com dados fictícios, sem valor clínico ou legal. Telemedicina conforme Resolução CFM nº 2.314/2022, IA conforme Resolução CFM nº 2.454/2026 e LGPD. O MedUp é um serviço de assinatura de cuidado médico, não é plano de saúde.<br><br>Desenvolvido por NexusUp Company<br>NexusUp.company · v${MEDUP_CONFIG.version}</div>`;
}
function sideMember() {
  const R = (k, t, s, ic) => `<button data-a="role" data-v="${k}" class="${ui.role === k ? 'on' : ''}">${I(ic)}<span>${t}<small>${s}</small></span></button>`;
  return `<div class="brand"><svg viewBox="0 0 120 120"><use href="#mark"/></svg><div><span class="wm">med<b>up</b></span><small>${AUTH ? (AUTH.role === 'gestao' ? 'Acesso de gestão' : 'Acesso de médico') : 'Acesso por convite'}</small></div></div>
 ${AUTH ? `<div class="seg">${R('d', 'App do médico', 'Fila, agenda, prontuário', 'steth')}${AUTH.role === 'gestao' ? R('a', 'Painel de gestão', 'Escala, médicos, conteúdo', 'chart') : ''}</div>
 <div class="hint"><b>${esc(AUTH.name || '')}</b><br>Acesso individual por convite. Você não vê os dados de cadastro, os pagamentos nem a conversa do paciente com o assistente.</div>
 ${netLine()}<button class="reset" data-a="logout">Sair</button>` : '<div class="hint">Entre com o convite que você recebeu ou com seu e-mail e senha.</div>'}
 <div class="foot">Protótipo com dados fictícios, sem valor clínico ou legal. O MedUp é um serviço de assinatura de cuidado médico, não é plano de saúde.<br><br>Desenvolvido por NexusUp Company<br>NexusUp.company · v${MEDUP_CONFIG.version}</div>`;
}
function mbar() {
  if (isMember()) return AUTH ? (AUTH.role === 'gestao' ? [['d', 'Médico'], ['a', 'Gestão']] : [['d', 'Médico']]).map(([k, t]) => `<button data-a="role" data-v="${k}" class="${ui.role === k ? 'on' : ''}">${t}</button>`).join('') + '<button data-a="logout">Sair</button>' : '';
  return [['p', 'Paciente'], ['d', 'Médico'], ['a', 'Gestão']].map(([k, t]) => `<button data-a="role" data-v="${k}" class="${ui.role === k ? 'on' : ''}">${t}</button>`).join(''); }
function phone(inner, extra = '') {
  const off = D && !NET.online ? '<div class="offbar">Sem conexão · tentando de novo</div>' : '';
  return `<div class="phone"><div class="screen"><div class="notch"></div><div class="sbar"><span class="clk">${hm(Date.now())}</span><span>5G ▪▪▪</span></div>${off}${inner}${extra}</div></div>`;
}
function toastHtml(role) {
  if (D && D.notif && D.notif.to === role && D.notif.id !== ui.seenNotif) { ui.seenNotif = D.notif.id; ui.toast = { role, txt: D.notif.txt, until: Date.now() + 3800 }; }
  if (ui.toast && ui.toast.role === role && ui.toast.until > Date.now()) {
    clearTimeout(timers.toast); timers.toast = setTimeout(() => { const t = document.querySelector('.toast'); if (t) t.remove(); }, Math.max(300, ui.toast.until - Date.now()));
    return `<div class="toast" role="status"><div class="ico k">${I('bell', '')}</div><div>${esc(ui.toast.txt)}</div></div>`;
  }
  return '';
}
function localToast(role, txt) { ui.toast = { role, txt, until: Date.now() + 3400 }; }
function loadingView() {
  const err = !NET.online && NET.err;
  return phone(`<div class="body" style="display:flex"><div class="pad col" style="flex:1;align-items:center;justify-content:center;text-align:center;gap:16px">
  <svg viewBox="0 0 120 120" style="width:64px;height:64px"><use href="#mark"/></svg>
  ${err ? `<h2>Não consegui falar com o banco</h2><p class="muted sm" style="line-height:1.5">Verifique a internet e tente de novo.</p><button class="btn" data-a="retry">Tentar de novo</button>` : `<div class="spin" style="width:44px;height:44px"></div><p class="muted">Preparando sua demonstração…</p>`}</div></div>`);
}

/* ---------- render ---------- */
function render() {
  try { sessionStorage.setItem('medup-role', ui.role); } catch (e) {}
  $('#side').innerHTML = side(); $('#mbar').innerHTML = mbar();
  const b0 = document.querySelector('#stage .body'), prev = b0 ? b0.scrollTop : 0;
  const keep = {}; document.querySelectorAll('#stage video.rv, #stage video.lv').forEach(v => { keep[v.id] = v; });
  const sh0 = document.querySelector('#stage .sheet h2'), sheetWas = sh0 ? sh0.textContent : null;
  $('#stage').innerHTML = needLogin() ? viewLogin() : !D ? loadingView() : ui.role === 'p' ? viewP() : ui.role === 'd' ? viewD() : viewA();
  for (const id in keep) { const n = document.getElementById(id); if (n && n !== keep[id] && n.tagName === 'VIDEO') n.replaceWith(keep[id]); }
  const sh1 = document.querySelector('#stage .sheet h2');   // mesma folha aberta: não repete a animação de entrada
  if (sh1 && sheetWas === sh1.textContent) document.querySelectorAll('#stage .sheet-bg, #stage .sheet').forEach(x => x.classList.add('still'));
  attachVideos();
  const b = document.querySelector('#stage .body');
  if (b && ui._chatBottom) b.scrollTop = b.scrollHeight;
  else if (b && ui._keepScroll) b.scrollTop = prev;
  ui._keepScroll = false; ui._chatBottom = false;
  tick();
}
function softRender() {
  const a = document.activeElement;
  if (a && ['TEXTAREA', 'INPUT', 'SELECT'].includes(a.tagName) && a.closest('#stage')) { clearTimeout(timers.soft); timers.soft = setTimeout(softRender, 800); return; }
  const chat = ui.role === 'p' && ui.p.s === 'chat';
  if (chat) { const b = document.querySelector('#stage .body'); ui._chatBottom = !b || b.scrollHeight - b.scrollTop - b.clientHeight < 60; }
  ui._keepScroll = !ui._chatBottom; render();
}
function tick() {
  document.querySelectorAll('.clk').forEach(e => e.textContent = hm(Date.now()));
  document.querySelectorAll('[data-since]').forEach(e => e.textContent = mmss(Date.now() - Number(e.dataset.since)));
  document.querySelectorAll('[data-until]').forEach(e => e.textContent = Math.max(0, Math.ceil((Number(e.dataset.until) - Date.now()) / 1000)));
}
function onData() {
  if (!ui.booted) {
    ui.booted = true; ui.seenNotif = D.notif ? D.notif.id : 0;
    if (planCode()) ui.p.s = 'home';
  }
  if (!roleOk(ui.role)) ui.role = 'd';
  memberProfile();
  checkAlarms(); softRender(); natSync();
}
function onNet() { const s = $('#side'); if (s && D) { const n = s.querySelector('.netl'); if (n) n.outerHTML = netLine(); } }

/* ---------- alarme de remédio ---------- */
function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = ui._ac || (ui._ac = new C());
    [0, .28, .56].forEach((t, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = i === 2 ? 1046 : 880; g.gain.setValueAtTime(.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.18, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + .22); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .25); });
  } catch (e) {}
}
function toque() {   // o toque do MedUp (som/medup-toque.m4a); sem áudio liberado, cai no bipe
  try { const a = ui._toque || (ui._toque = new Audio('som/medup-toque.m4a')); a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => beep()); } catch (e) { beep(); }
}
function openAlarm(m, t) {
  ui.p.alarm = { m: m.id, t }; ui.p.sheet = 'alarm';
  if (ui.role === 'p' && !NATIVE) toque();   // no APK quem toca é o alarme do Android
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('MedUp · hora do remédio', { body: m.name + ' ' + (m.dose || '') + ' às ' + hm(t), icon: 'icon-192.png' }); } catch (e) {}
}
function checkAlarms() {
  if (!D || !planCode() || ui.p.sheet) return;
  const due = dosesOn(today()).find(d => d.state === 'agora' && !ui.alerted[d.med.id + d.sched + (d.log ? d.log.snooze_until : '')]);
  if (!due) return;
  ui.alerted[due.med.id + due.sched + (due.log ? due.log.snooze_until : '')] = 1;
  openAlarm(due.med, due.sched);
  if (ui.role !== 'p') localToast(ui.role, 'Paciente: hora do remédio (' + due.med.name + ')');
  render();
}

/* ---------- regras de ação ---------- */
function ensureDocs(q) {
  if (D.documents.some(d => d.queue_id === q.id)) return;
  const by = q.doctor_name || refDoc().name;
  put('medup_documents', { id: newId(), queue_id: q.id, patient_name: q.patient_name, type: 'Receita', title: 'Receita — Paracetamol', issued_by: by, body: 'Paracetamol 750 mg — 1 comprimido a cada 8 horas, se dor ou febre, por até 3 dias.\nHidratação e repouso.\n(Exemplo ilustrativo — protótipo.)' });
  put('medup_documents', { id: newId(), queue_id: q.id, patient_name: q.patient_name, type: 'Atestado', title: 'Atestado — 1 dia', issued_by: by, body: 'Atesto que ' + q.patient_name + ' esteve em consulta por telemedicina e deve permanecer em repouso por 1 (um) dia.\n(Exemplo ilustrativo — protótipo.)' });
}
function acceptQ(id, mode) {
  const q = D.queue.find(x => x.id === id); if (!q || q.status !== 'aguardando') return;
  const doc = mode === 'auto' ? refDoc() : curDoc();
  put('medup_queue', { id, status: 'em_consulta', started_at: new Date().toISOString(), doctor_name: doc.name, auto: mode === 'auto' });
  notify('p', doc.name + ' aceitou sua chamada'); render();
}
function finishQ(id, by) {
  const q = D.queue.find(x => x.id === id); if (!q || q.status === 'finalizada') return;
  put('medup_queue', { id, status: 'finalizada', ended_at: new Date().toISOString() });
  ensureDocs(q); log('Plantão finalizado — ' + q.patient_name); notify(by === 'p' ? 'd' : 'p', 'Consulta finalizada');
}
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
function openMedForm(f, note) { ui.p.medForm = Object.assign({ patient_name: me().name, times: [] }, f || {}, note ? { note } : {}); pGo('medform'); }
function medsFromDocFlow(doc) {
  const list = medsFromDoc(doc);
  if (!list.length) { localToast('p', Array.isArray(doc.items) && doc.items.length ? 'Os remédios desta receita são “se necessário”: não têm horário fixo para lembrete.' : 'Não encontrei remédios nesta receita.'); render(); return; }
  ui.p.medQueue = list.slice(1).map(m => Object.assign(m, { source: 'receita', patient_name: doc.patient_name || me().name }));
  openMedForm(Object.assign(list[0], { source: 'receita', patient_name: doc.patient_name || me().name }), 'Lido da receita de ' + (doc.issued_by || 'seu médico') + (list.length > 1 ? ' · remédio 1 de ' + list.length : '') + '. Confira e salve.');
  render();
}

function act(a, d, el) {
  const p = ui.p, dd = ui.d;
  if (a.startsWith('su-') && signupAct(a, d)) return;
  if (a.startsWith('rx-') && rxAct(a, d)) return;
  if (a.startsWith('li-') && loginAct(a)) return;
  switch (a) {
    /* geral */
    case 'role': if (roleOk(d.v)) { ui.role = d.v; render(); } break;
    case 'logout': logout(); break;
    case 'retry': pull(true); render(); break;
    case 'reset': rtcStop('p'); rtcStop('d'); newWorkspace(); ui.booted = false; Object.assign(ui.p, { s: 'welcome', tab: 'home', prev: [], sel: null, curQ: null, sheet: null, medForm: null }); Object.assign(ui.d, { s: 'home', tab: 'home', callId: null, sheet: null }); ui.alerted = {}; render(); pull(true); break;
    case 'newwin': window.open(shareLink('&v=medico'), 'medup-medico', 'width=480,height=900'); break;
    case 'share': { const l = shareLink(); const done = () => { localToast(ui.role, 'Link copiado. Quem abrir vê esta mesma demonstração.'); render(); };
      if (navigator.clipboard) navigator.clipboard.writeText(l).then(done, () => { localToast(ui.role, l); render(); }); else { localToast(ui.role, l); render(); } break; }
    case 'toast': localToast(ui.role, d.v); render(); break;
    case 'sheet-close': p.sheet = null; dd.sheet = null; ui.a.sheet = null; render(); break;
    /* paciente: navegação */
    case 'p-go': pGo(d.s); render(); break;
    case 'p-back': p.s = p.prev.pop() || 'home'; p.sheet = null; render(); break;
    case 'p-tab': p.tab = d.v; p.s = 'home'; p.prev = []; render(); break;
    case 'p-go-spec': pGo('spec'); render(); break;
    case 'p-go-visit': pGo(planCode() === 'casa' ? 'visit' : 'upsell'); render(); break;
    case 'p-go-family': pGo('family'); render(); break;
    case 'p-go-plans': p.sel = planCode(); pGo('plans'); render(); break;
    case 'p-go-visitstatus': pGo('visitstatus', { curV: d.id }); render(); break;
    case 'p-go-chat': pGo('chat'); ui._chatBottom = true; render(); break;
    case 'p-go-video': pGo('video', { curVid: d.id }); render(); break;
    case 'p-go-videos': pGo('videos'); render(); break;
    case 'upsell': case 'go-casa': p.sel = 'casa'; pGo('plans'); render(); break;
    case 'go-fam': p.sel = 'familia'; pGo('plans'); render(); break;
    case 'viewdoc': pGo('doc', { curDoc: d.id }); render(); break;
    /* planos e pagamento */
    case 'pickplan': p.sel = d.v; ui._keepScroll = true; render(); break;
    case 'plan-next': {
      const s = mainSub();
      if (s) { put('medup_subscriptions', { id: s.id, plan_code: p.sel }); log('Troca de plano — ' + planBy(p.sel).name); p.s = 'home'; p.prev = []; p.tab = 'perfil'; localToast('p', 'Plano alterado para ' + planBy(p.sel).name); render(); }
      else { pGo('pay'); render(); } break;
    }
    case 'paymethod': p.payMethod = d.v; render(); break;
    case 'pay':
      p.paying = true; render();
      setTimeout(() => {
        const sid = newId(), P = planBy(p.sel);
        put('medup_subscriptions', { id: sid, holder_name: me().name, plan_code: p.sel, status: 'ativa', is_main: true, next_charge_at: addDays(new Date(), 30).toISOString() });
        put('medup_payments', { id: newId(), subscription_id: sid, amount: P.price, method: p.payMethod || 'pix', status: 'pago' });
        log('Novo assinante — ' + firstName(me().name) + ' · plano ' + P.name);
        p.paying = false; p.s = 'home'; p.tab = 'home'; p.prev = []; localToast('p', 'Pagamento confirmado. Bem-vinda ao MedUp!'); render();
      }, 1200); break;
    case 'cancel-sub': { const s = mainSub(); if (s) { put('medup_subscriptions', { id: s.id, status: 'cancelada' }); log('Assinatura cancelada — ' + me().name); } p.sheet = null; p.s = 'welcome'; p.prev = []; render(); break; }
    /* plantão */
    case 'sos': p.tri = { who: null, syms: [], other: '', since: 'Hoje' }; pGo('triage'); render(); break;
    case 'tri': {
      const o = document.getElementById('tri-other'); if (o) p.tri.other = o.value;
      if (d.k === 'sym') { const L = p.tri.syms || (p.tri.syms = []), i = L.indexOf(d.v); if (i >= 0) L.splice(i, 1); else L.push(d.v); }
      else p.tri[d.k] = d.v;
      ui._keepScroll = true; render();
      if (d.k === 'sym' && d.v === 'Outro' && p.tri.syms.includes('Outro')) { const n = document.getElementById('tri-other'); if (n) n.focus(); }
      break;
    }
    case 'tri-send': {
      const o = document.getElementById('tri-other'); if (o) p.tri.other = o.value;
      const sym = triSymptom(p.tri); if (!sym) { localToast('p', p.tri.syms.includes('Outro') ? 'Descreva o que está sentindo.' : 'Marque pelo menos um sintoma.'); render(); break; }
      const id = newId(), who = p.tri.who || me().name;
      put('medup_queue', { id, patient_name: who, symptom: sym.slice(0, 200), since_label: p.tri.since, status: 'aguardando' });
      p.curQ = id; p.s = 'calling'; p.prev = ['home']; ss.set('medup-pcall', id);
      if (rtcSupported()) getMedia('p').then(attachVideos).catch(() => {});   // pede câmera já no toque
      notify('d', 'Novo paciente no plantão — ' + who); log('Plantão — ' + who + ' entrou na fila'); render(); break;
    }
    case 'cancel-call': { const q = myQ(); rtcStop('p'); ss.set('medup-pcall', null); if (q) put('medup_queue', { id: q.id, status: 'cancelada' }); p.s = 'home'; p.prev = []; log('Chamada cancelada pelo paciente'); render(); break; }
    case 'ctl': { const side = ui.role === 'd' ? 'd' : 'p', st = ui[side]; if (d.v === 'mic') st.mic = st.mic === false; if (d.v === 'cam') st.cam = st.cam === false; if (d.v === 'chat') localToast(ui.role, 'Chat da consulta (simulado)'); applyMute(side); render(); break; }
    case 'sim-accept': { const q = myQ(); if (q) acceptQ(q.id, 'auto'); break; }
    case 'sel-link': if (el && el.select) { el.select(); try { el.setSelectionRange(0, 99999); } catch (e) {} } break;
    case 'inv-retry': { const q = myQ(); if (q) delete INVS[q.id]; render(); break; }
    case 'doc-link-wa': {   // o próprio <a> abre o WhatsApp; redesenhar agora tiraria o link da tela e cancelaria a abertura
      if (!myQ()) break;
      p.linkSent = true; clearTimeout(timers.accept);            // com médico de verdade a caminho, não simula sozinho
      localToast('p', 'Escolha o médico no WhatsApp e envie. Ele abre direto na chamada.');
      setTimeout(render, 700); break; }
    case 'copy-doc-link': {
      const q = myQ(); if (!q) break;
      const l = docLink(q); if (!l) { localToast('p', 'Gerando o link seguro, um instante…'); render(); break; }
      p.linkSent = true; clearTimeout(timers.accept);
      const okMsg = 'Link copiado. Cole no WhatsApp do médico: ele abre direto na chamada.';
      const falhou = 'Não consegui copiar sozinho. Toque no link acima, segure e escolha Copiar.';
      const legado = () => {                                      // navegador sem a API de área de transferência
        const t = document.createElement('textarea'); t.value = l; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(t); t.select(); try { t.setSelectionRange(0, l.length); } catch (e) {}
        let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
      };
      const done = t => { localToast('p', t); render(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(l).then(() => done(okMsg), () => done(legado() ? okMsg : falhou));
      else done(legado() ? okMsg : falhou);
      break; }
    case 'rtc-play': { const v = document.getElementById('rv-' + d.v); if (v) v.play().catch(() => {}); if (el) el.hidden = true; break; }
    case 'rtc-retry': if (dd.callId) { rtcStartDoctor(dd.callId); localToast('d', 'Reconectando o vídeo…'); render(); } break;
    case 'call-end': { const q = myQ(); rtcStop('p'); ss.set('medup-pcall', null); if (q) finishQ(q.id, 'p'); p.s = 'summary'; render(); break; }
    case 'rate': { const q = myQ(); if (q) put('medup_queue', { id: q.id, rating: Number(d.v) }); ui._keepScroll = true; render(); break; }
    case 'sum-done': ss.set('medup-pcall', null); p.s = 'home'; p.tab = 'home'; p.prev = []; p.curQ = null; render(); break;
    /* consultas */
    case 'p-book': p.book = { doc: d.id, day: null, slot: null, who: d.who || me().name }; pGo('book'); render(); break;
    case 'bk': p.book[d.k] = d.v; if (d.k === 'day') p.book.slot = null; ui._keepScroll = true; render(); break;
    case 'book': {
      const b = p.book, doc = docById(b.doc), kinds = doc.role === 'especialista' ? ['especialista'] : ['teleconsulta', 'retorno'];
      const sl = freeSlots(doc, b.day, kinds).find(s => s.t === b.slot);
      if (!sl) { localToast('p', 'Esse horário acabou de ser ocupado. Escolha outro.'); b.slot = null; render(); break; }
      const isSpec = doc.role === 'especialista', price = isSpec ? (specIncludedLeft() ? 0 : (lim('specialist_price') || 128)) : 0;
      put('medup_appointments', { id: newId(), patient_name: b.who || me().name, doctor_id: doc.id, specialty: doc.specialty, kind: isSpec ? 'especialista' : 'teleconsulta', starts_at: at(b.day, b.slot).toISOString(), duration_min: sl.dur, status: 'agendada', price });
      log('Consulta agendada — ' + doc.specialty + ' com ' + doc.name); notify('d', 'Nova consulta: ' + (b.who || me().name) + ', ' + dayLabel(b.day) + ' às ' + b.slot);
      p.s = 'home'; p.tab = 'agenda'; p.prev = []; localToast('p', 'Consulta marcada: ' + dayLabel(b.day) + ' às ' + b.slot); render(); break;
    }
    case 'ap-confirm': put('medup_appointments', { id: d.id, status: 'confirmada' }); localToast('p', 'Presença confirmada'); render(); break;
    case 'ap-cancel': { const ap = D.appointments.find(x => x.id === d.id); if (!ap) break;
      if (Date.parse(ap.starts_at) - Date.now() < 2 * 3600000) { localToast('p', 'Pelo app, só até 2 horas antes. Fale com o suporte.'); render(); break; }
      put('medup_appointments', { id: d.id, status: 'cancelada' }); log('Consulta cancelada pelo paciente'); notify('d', 'Uma consulta foi cancelada e o horário voltou para a agenda'); render(); break; }
    /* visita */
    case 'vpick': { const a2 = document.getElementById('vaddr'); if (a2) p.vis.addr = a2.value; p.vis[d.k] = d.v; ui._keepScroll = true; render(); break; }
    case 'book-visit': {
      const a2 = document.getElementById('vaddr'); if (a2) p.vis.addr = a2.value; const v = p.vis, id = newId(), vd = D.doctors.find(x => x.role === 'visitas');
      put('medup_home_visits', { id, patient_name: me().name, address: v.addr, day_label: v.day, time_label: v.time, reason: v.why, status: 'agendada', doctor_name: vd ? vd.name : 'Médico de visitas' });
      log('Visita domiciliar solicitada — ' + v.day + ', ' + v.time); notify('d', 'Nova visita em casa solicitada');
      p.curV = id; p.s = 'visitstatus'; p.prev = ['home']; p.vis = { day: null, time: null, why: null, addr: v.addr }; localToast('p', 'Visita solicitada! Você acompanha por aqui.'); render(); break;
    }
    case 'adv-visit': { const v = D.visits.find(x => x.id === d.id); if (v && VIS_NEXT[v.status]) { const ns = VIS_NEXT[v.status]; put('medup_home_visits', { id: v.id, status: ns }); notify(ui.role === 'p' ? 'd' : 'p', ns === 'a_caminho' ? 'O médico saiu para a visita' : ns === 'em_atendimento' ? 'Atendimento em casa iniciado' : 'Visita concluída'); log('Visita — ' + VIS_ST[ns]); render(); } break; }
    /* família, diário */
    case 'sheet': p.sheet = d.v; render(); break;
    case 'save-dep': { const n = val('depn'), ag = parseInt(val('depa'), 10); if (!n || !(ag >= 0 && ag <= 120)) { localToast('p', 'Informe nome e idade.'); render(); break; }
      if (deps().length >= lim('dependents')) { localToast('p', 'Limite de dependentes do plano atingido.'); p.sheet = null; render(); break; }
      put('medup_patients', { id: newId(), titular_id: me().id, name: n.slice(0, 80), age: ag, relation: 'dependente' }); p.sheet = null; render(); break; }
    case 'rm-dep': remove('medup_patients', d.id); render(); break;
    case 'save-health': { const k = val('hk'), v = val('hv'); if (!v) break; put('medup_health_logs', { id: newId(), patient_name: me().name, kind: k, value: (k === 'peso' ? v.replace(',', '.') + ' kg' : v).slice(0, 20) }); p.sheet = null; localToast('p', 'Anotado no diário'); render(); break; }
    /* remédios */
    case 'dose': {
      const med = D.medications.find(x => x.id === d.m); if (!med) break;
      const sched = Number(d.t), l = doseLog(med, sched), v = d.v;
      put('medup_dose_logs', { id: l ? l.id : newId(), medication_id: med.id, scheduled_at: new Date(sched).toISOString(), status: v, logged_at: new Date().toISOString(), snooze_until: v === 'adiada' ? new Date(Date.now() + 15 * 60000).toISOString() : null });
      if (v === 'tomei' && med.stock != null && !(l && l.status === 'tomei')) put('medup_medications', { id: med.id, stock: Math.max(0, med.stock - (med.per_dose || 1)) });
      if (v === 'pulada' && lim('dependents') > 0) { log('Alerta ao cuidador: ' + med.patient_name + ' pulou ' + med.name + ' das ' + hm(sched)); localToast('p', 'Dose pulada. O cuidador da família foi avisado (simulado).'); }
      else localToast('p', v === 'tomei' ? 'Dose registrada. Muito bem!' : v === 'adiada' ? 'Vou lembrar de novo em 15 minutos.' : 'Dose marcada como pulada.');
      if (p.sheet === 'alarm') p.sheet = null; ui._keepScroll = true; render(); break;
    }
    case 'alarm-test': if (NATIVE) { const n = dosesOn(today()).concat(dosesOn(ymd(addDays(new Date(), 1)))).find(x => x.sched > Date.now()) || (myMeds()[0] && { med: myMeds()[0], sched: Date.now() }); if (!n) { localToast('p', 'Cadastre um remédio primeiro.'); render(); break; } natTest(n.med, n.sched); break; }
    { const n = dosesOn(today()).filter(x => x.sched <= Date.now() && !['tomei', 'pulada'].includes(x.state)).slice(-1)[0] || nextDose() || (myMeds()[0] && { med: myMeds()[0], sched: at(today(), myMeds()[0].times[0] || '08:00').getTime() }); if (!n) { localToast('p', 'Cadastre um remédio primeiro.'); render(); break; } openAlarm(n.med, n.sched); render(); break; }
    case 'notif-perm':
      if (NATIVE) { natAsk().then(ok => { localToast(ui.role, ok ? 'Alarme de remédio ativado neste celular.' : 'Sem permissão. Ative em Configurações > Apps > MedUp > Notificações.'); render(); }); break; }
      if (!('Notification' in window)) { localToast(ui.role, 'Este navegador não permite alertas. No app final eles chegam como notificação do celular.'); render(); break; }
      Notification.requestPermission().then(r => { localToast(ui.role, r === 'granted' ? 'Alertas ativados neste aparelho.' : 'Alertas não autorizados no navegador.'); render(); }); break;
    case 'med-new': openMedForm(d.pre ? Object.assign({ source: 'assistente' }, d.pre) : null); render(); break;
    case 'med-edit': { const m = D.medications.find(x => x.id === d.id); if (m) { openMedForm(JSON.parse(JSON.stringify(m))); render(); } break; }
    case 'med-import': { const doc = D.documents.filter(x => x.type === 'Receita' && familyNames().includes(x.patient_name || me().name)).slice(-1)[0]; if (!doc) { localToast('p', 'Nenhuma receita no app ainda.'); render(); break; } medsFromDocFlow(doc); break; }
    case 'med-from-doc': { const doc = D.documents.find(x => x.id === d.id); if (doc) medsFromDocFlow(doc); break; }
    case 'mf-times': { const e = document.getElementById('mf-times'); if (e) e.value = d.v; break; }
    case 'med-save': {
      const f = p.medForm || {}, name = val('mf-name');
      const times = [...new Set(val('mf-times').split(/[,;\s]+/).map(x => x.replace('h', ':').replace(/^(\d{1,2})$/, '$1:00')).filter(x => /^\d{1,2}:\d{2}$/.test(x) && toMin(x) < 1440).map(x => pad2(x.split(':')[0]) + ':' + x.split(':')[1]))].sort();
      if (!name) { localToast('p', 'Informe o nome do remédio.'); render(); break; }
      if (!times.length) { localToast('p', 'Informe ao menos um horário, ex.: 08:00.'); render(); break; }
      const st = parseInt(val('mf-stock'), 10);
      put('medup_medications', { id: f.id || newId(), patient_name: val('mf-who') || me().name, name: name.slice(0, 80), dose: val('mf-dose').slice(0, 40), instructions: val('mf-instr').slice(0, 160), times, stock: st >= 0 ? st : null, source: f.source || 'manual', active: true });
      log('Lembretes de remédio criados — ' + name);
      if (p.medQueue.length) { const nx = p.medQueue.shift(); p.medForm = Object.assign({ patient_name: me().name }, nx, { note: 'Próximo remédio da receita. Confira e salve.' }); localToast('p', name + ' salvo.'); render(); break; }
      p.medForm = null; p.s = 'home'; p.tab = 'meds'; p.prev = []; localToast('p', 'Lembretes de ' + name + ' salvos.'); render(); break;
    }
    case 'med-del': put('medup_medications', { id: d.id, active: false }); p.medForm = null; p.medQueue = []; p.s = 'home'; p.tab = 'meds'; p.prev = []; localToast('p', 'Lembretes desligados.'); render(); break;
    case 'renew': { const m = D.medications.find(x => x.id === d.id); p.book = { doc: refDoc().id, day: null, slot: null, who: m ? m.patient_name : me().name }; pGo('book'); render(); break; }
    case 'ai-act': { const m = D.ai.find(x => x.id === d.mid), ac = m && m.payload && m.payload.actions && m.payload.actions[Number(d.ix)]; if (ac) act(ac.a, Object.assign({}, ac), el); break; }
    case 'ai-chip': chatSend(d.v); break;
    /* médico */
    case 'd-tab': dd.tab = d.v; dd.s = 'home'; render(); break;
    case 'd-avail': { const c = curDoc(); put('medup_doctors', { id: c.id, online: !c.online }); log(c.name + (c.online ? ' ficou disponível' : ' entrou em pausa')); render(); break; }
    case 'd-accept': { const q = D.queue.find(x => x.id === d.id);
      if (q && q.status === 'em_consulta') { act('d-join', d, el); break; }
      if (!q || q.status !== 'aguardando' || !qLive(q)) { dd.pendingQ = null; ss.set('medup-dcall', null); localToast('d', 'Essa chamada já terminou.'); render(); break; }
      acceptQ(d.id, 'manual'); dd.callId = d.id; dd.s = 'call'; dd.pendingQ = null; ss.set('medup-dcall', d.id); render(); rtcStartDoctor(d.id); break; }
    case 'd-join': dd.callId = d.id; dd.s = 'call'; dd.pendingQ = null; ss.set('medup-dcall', d.id); render(); if (!RTC.d || RTC.d.qid !== d.id) rtcStartDoctor(d.id); break;
    case 'd-later': dd.pendingQ = null; ss.set('medup-dcall', null); render(); break;
    case 'd-end': { rtcStop('d'); ss.set('medup-dcall', null); const q = D.queue.find(x => x.id === dd.callId); const n = document.getElementById('dnotes'); if (q && n) put('medup_queue', { id: q.id, notes: n.value.slice(0, 3000) }); if (q) finishQ(q.id, 'd'); dd.s = 'home'; dd.callId = null; localToast('d', 'Consulta finalizada. Documentos enviados.'); render(); break; }
    case 'd-sheet': { const q = D.queue.find(x => x.id === dd.callId), n = document.getElementById('dnotes'); if (q && n) put('medup_queue', { id: q.id, notes: n.value.slice(0, 3000) }); dd.sheet = d.v; render(); break; }
    case 'd-issue': {
      const q = D.queue.find(x => x.id === dd.callId); if (!q) break;
      if (d.v === 'receita') { rxIssue(); break; }
      let body, title, type;
      { type = 'Atestado'; const n = val('fdias') || '1'; title = 'Atestado — ' + n + (n === '1' ? ' dia' : ' dias'); body = 'Atesto que ' + q.patient_name + ' esteve em consulta por telemedicina e deve permanecer em repouso por ' + n + ' dia(s).\n(Exemplo ilustrativo — protótipo.)'; }
      put('medup_documents', { id: newId(), queue_id: q.id, patient_name: q.patient_name, type, title, body, issued_by: curDoc().name });
      dd.sheet = null; notify('p', type + ' emitido por ' + curDoc().name); log(type + ' emitido — ' + q.patient_name); render(); break;
    }
    case 'ag-seg': dd.agSeg = d.v; render(); break;
    case 'ag-day': dd.agDay = ymd(addDays(parseYmd(dd.agDay || today()), Number(d.v))); render(); break;
    case 'ag-pick': dd.agDay = d.v; dd.agSeg = 'dia'; render(); break;
    case 'ag-done': put('medup_appointments', { id: d.id, status: 'realizada' }); log('Consulta realizada — ' + curDoc().name); ui._keepScroll = true; render(); break;
    case 'ag-noshow': put('medup_appointments', { id: d.id, status: 'falta' }); log('Falta registrada na agenda de ' + curDoc().name); ui._keepScroll = true; render(); break;
    case 'rule-del': remove('medup_availability_rules', d.id); ui._keepScroll = true; render(); break;
    case 'rule-save': {
      const s = val('r-s'), e = val('r-e');
      if (!/^\d{2}:\d{2}$/.test(s) || !/^\d{2}:\d{2}$/.test(e) || toMin(e) <= toMin(s)) { localToast('d', 'O fim precisa ser depois do início.'); render(); break; }
      put('medup_availability_rules', { id: newId(), doctor_id: curDoc().id, weekday: Number(val('r-wd')), start_time: s, end_time: e, kind: val('r-k') });
      dd.sheet = null; localToast('d', 'Horário salvo. Já aparece para os pacientes.'); render(); break;
    }
    case 'exc-del': remove('medup_availability_exceptions', d.id); ui._keepScroll = true; render(); break;
    case 'exc-save': {
      const day = val('x-d'), all = document.getElementById('x-all') && document.getElementById('x-all').checked;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { localToast('d', 'Escolha a data.'); render(); break; }
      put('medup_availability_exceptions', { id: newId(), doctor_id: curDoc().id, day, start_time: all ? null : val('x-s'), end_time: all ? null : val('x-e'), reason: val('x-r').slice(0, 80) || 'Folga' });
      dd.sheet = null; localToast('d', 'Bloqueio salvo.'); render(); break;
    }
    case 'shift-swap': { const s = D.shifts.find(x => x.id === d.id); if (!s) break; const ns = s.status === 'troca_pedida' ? 'escalado' : 'troca_pedida'; put('medup_shifts', { id: s.id, status: ns }); log(curDoc().name + (ns === 'troca_pedida' ? ' pediu troca do plantão de ' : ' cancelou o pedido de troca de ') + dayLabel(s.starts_at).toLowerCase() + ' ' + hm(s.starts_at)); render(); break; }
    case 'shift-take': put('medup_shifts', { id: d.id, doctor_id: curDoc().id, status: 'escalado' }); log(curDoc().name + ' assumiu um turno do plantão'); localToast('d', 'Turno assumido.'); render(); break;
    case 'd-as': dd.docId = d.id; dd.sheet = null; try { localStorage.setItem('medup-doc', d.id); } catch (e) {} render(); break;
    /* gestão */
    case 'a-tab': ui.a.tab = d.v; render(); break;
    case 'a-sheet': ui.a.sheet = d.v; render(); break;
    case 'a-addsub': { const names = ['Lucas Ferreira', 'Patrícia Gomes', 'Ricardo Almeida', 'Beatriz Nunes', 'Thiago Martins', 'Aline Rocha']; const pk = plans()[Math.floor(Math.random() * plans().length)].code, n = names[Math.floor(Math.random() * names.length)];
      put('medup_subscriptions', { id: newId(), holder_name: n, plan_code: pk, status: 'ativa', is_main: false, next_charge_at: addDays(new Date(), 30).toISOString() }); log('Novo assinante — plano ' + planBy(pk).name); render(); break; }
    case 'a-docsave': { const n = val('nd-n'), crm = val('nd-crm'); if (!n || !crm) { localToast('a', 'Informe nome e CRM.'); render(); break; }
      put('medup_doctors', { id: newId(), name: n.slice(0, 80), crm: crm.slice(0, 12), uf: (val('nd-uf') || 'MA').toUpperCase().slice(0, 2), rqe: val('nd-rqe').slice(0, 12) || null, specialty: val('nd-sp').slice(0, 60) || 'Clínica geral', role: val('nd-r'), status: 'em_validacao', online: false });
      log('Médico cadastrado para validação — ' + n); ui.a.sheet = null; render(); break; }
    case 'a-invite': {   // convite sem chamada: médico ou gestão novo
      memberInvite(d.v).then(l => {
        const texto = 'Convite para o MedUp (' + (d.v === 'gestao' ? 'gestão' : 'médico') + '), vale 24 horas: ' + l;
        const ok = () => { localToast('a', 'Convite copiado. Mande para a pessoa: ela cria o acesso com e-mail e senha.'); render(); };
        if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: 'Convite MedUp', text: texto }).then(ok, () => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(texto).then(ok, () => { localToast('a', l); render(); });
        else { localToast('a', l); render(); }
      }).catch(e => { localToast('a', 'Não foi possível gerar o convite: ' + (e.message || e)); render(); });
      break; }
    case 'a-member-rm': {
      const m = (D.members || []).find(x => x.id === d.id); if (!m) break;
      if (!confirm('Remover o acesso de ' + m.name + '? A pessoa sai na hora e precisa de um convite novo para voltar.')) break;
      rpc('medup_member_remove', { p_key: WS, p_member: m.id }).then(() => { localToast('a', 'Acesso de ' + m.name + ' removido.'); pull(true); })
        .catch(e => { localToast('a', 'Não foi possível remover: ' + (e.message || e)); render(); });
      break; }
    case 'a-validate': { const doc = docById(d.id); put('medup_doctors', { id: d.id, status: 'ativo' }); log('CRM validado — ' + (doc ? doc.name : '')); render(); break; }
    case 'a-vsave': { const t = val('nv-t'); if (!t) { localToast('a', 'Informe o título.'); render(); break; } const u = val('nv-u');
      put('medup_videos', { id: newId(), title: t.slice(0, 120), theme: val('nv-th'), publish_date: val('nv-d') || null, status: u ? 'publicado' : 'planejado', video_url: u || null, duration_s: 60 }); log('Novo tema na fila do vídeo do dia — ' + t); ui.a.sheet = null; render(); break; }
  }
}
function onChange(e) {
  const el = e.target, a = el.dataset && el.dataset.a2; if (!a || !el.value) return;
  if (a === 'a-assign') { const doc = docById(el.value); put('medup_shifts', { id: el.dataset.id, doctor_id: el.value, status: 'escalado' }); log('Escala: ' + (doc ? doc.name : '') + ' escalado em turno aberto'); render(); }
  if (a === 'a-vstatus') { const v = D.videos.find(x => x.id === el.dataset.id); put('medup_videos', { id: el.dataset.id, status: el.value, reviewer: ['em_revisao', 'aprovado', 'publicado'].includes(el.value) && v && !v.reviewer ? refDoc().name : (v ? v.reviewer : null) }); if (el.value === 'publicado' && v && !v.video_url) localToast('a', 'Sem link do vídeo, o paciente continua vendo "Em produção".'); render(); }
}

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  const tt = e.target.closest('.toast'); if (tt) { ui.toast = null; tt.remove(); return; }
  const bg = e.target.closest('.sheet-bg');
  if (bg && e.target === bg) { if (ui.p.sheet === 'alarm') return; ui.p.sheet = null; ui.d.sheet = null; ui.a.sheet = null; render(); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.classList.contains('sheet-bg')) return;
  if (el.tagName === 'SELECT') return;
  if (!D && !['retry', 'role', 'reset', 'logout'].includes(el.dataset.a) && !el.dataset.a.startsWith('li-')) return;
  act(el.dataset.a, el.dataset, el);
});
document.addEventListener('change', e => { if (D) onChange(e); suInput(e); if (D) rxInput(e); });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  if (f.dataset.form === 'chat') { const q = document.getElementById('chatq'); const v = q ? q.value : ''; ui.p.chatDraft = ''; chatSend(v); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'chatq') ui.p.chatDraft = e.target.value;
  if (e.target.id === 'tri-other') { ui.p.tri.other = e.target.value; const b = document.querySelector('[data-a="tri-send"]'); if (b) b.disabled = !triSymptom(ui.p.tri); }
  suInput(e); if (D) rxInput(e);
});
function suInput(e) {
  const el = e.target, s = ui.p.su; if (!s || !el.id || !el.id.startsWith('su-')) return;
  if (el.type === 'checkbox') {
    s.cons[el.id.slice(5)] = el.checked;
    const b = document.querySelector('[data-a="su-finish"]'); if (b) b.disabled = !CONS.filter(c => c[2]).every(c => s.cons[c[0]]);
    return;
  }
  const k = el.id.slice(3), mask = { cpf: maskCpf, phone: maskPhone, cep: maskCep, codeIn: v => onlyDigits(v).slice(0, 6) }[k];
  if (mask) { const v = mask(el.value); if (v !== el.value) el.value = v; }
  s[k] = el.value;
  if (s.err[k]) { s.err[k] = null; el.classList.remove('bad'); const f = el.parentNode.querySelector('.ferr'); if (f) f.remove(); }
  if (k === 'cep' && onlyDigits(el.value).length === 8 && s._cep !== onlyDigits(el.value)) { s._cep = onlyDigits(el.value); lookupCep(el.value); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(false); });

/* ---------- início ---------- */
setInterval(tick, 1000);
const inCallUi = () => (ui.p.curQ && ['calling', 'call'].includes(ui.p.s)) || ui.d.s === 'call';
setInterval(() => { if (!D) return; if (inCallUi()) pull(false); rtcTick(); }, 1000);
setInterval(() => { if (!document.hidden && D) pull(false); }, MEDUP_CONFIG.pollMs);
setInterval(() => { if (D) checkAlarms(); }, 15000);
setInterval(() => { if (D && ui.role === 'd' && ui.d.s === 'home' && D.queue.some(q => q.status === 'aguardando' && qLive(q))) softRender(); }, 15000);
/* ---------- atualização sozinha ----------
   Quem deixa o app aberto no celular continuaria com o código antigo. A cada 2 min (e ao voltar para o app)
   ele confere a versão publicada; se mudou, recarrega na primeira hora segura: fora de chamada, sem folha
   aberta, sem campo em edição e fora do cadastro. */
const UPD = { v: null };
function updSafe() {
  const a = document.activeElement;
  return !inCallUi() && !ui.p.sheet && !ui.d.sheet && !ui.a.sheet && !['signup', 'verify', 'consent'].includes(ui.p.s)
    && !(a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) && a.closest('#stage'));
}
function updTry() { if (UPD.v && UPD.v !== MEDUP_CONFIG.version && updSafe()) location.reload(); }
function updCheck() {
  if (NATIVE) { natUpdCheck(); return; }
  if (!location.protocol.startsWith('http')) return;
  fetch('js/config.js?u=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => {
    const m = /version:\s*'([^']+)'/.exec(t); if (m) { UPD.v = m[1]; updTry(); }
  }).catch(() => {});
}
setInterval(updCheck, 120000);
setInterval(updTry, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updCheck(); });
(function boot() {
  const c = loadCache();
  if (c && Array.isArray(c.doctors)) { applyState(c); onData(); } else render();
  pull(true); inviteWithSession();
  if (!NATIVE && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (NATIVE) natSetup();
})();
