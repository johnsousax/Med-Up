/* MedUp — protótipo funcional · base: utilitários, banco (Supabase) e regras de negócio.
   Desenvolvido por NexusUp Company — NexusUp.company */
'use strict';

/* ---------------- utilitários ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => (crypto.randomUUID ? crypto.randomUUID() :
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const I = (n, c = '') => `<svg class="i ${c}"><use href="#ic-${n}"/></svg>`;
const money = n => 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
const DOC_AV = '<svg viewBox="0 0 200 200"><use href="#doc-av"/></svg>';
const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DOWL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const pad2 = n => String(n).padStart(2, '0');
/* Datas e horas sempre no horário de Brasília (America/Sao_Paulo: UTC−3 fixo, sem horário de verão desde 2019),
   não no fuso do aparelho. Assim médico e paciente veem a mesma hora, mesmo com o celular em Manaus ou em viagem.
   brt(t) devolve uma data cujos campos UTC são o relógio de Brasília. */
const BR_OFF = 3 * 3600000;
const brt = t => new Date(new Date(t).getTime() - BR_OFF);
const ymd = d => { d = brt(d); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); };
const parseYmd = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d) + BR_OFF); };   // 00:00 em Brasília
const addDays = (d, n) => new Date(new Date(d).getTime() + n * 86400000);
const at = (day, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return new Date(parseYmd(typeof day === 'string' ? day : ymd(day)).getTime() + (h * 60 + m) * 60000); };
const hm = t => { const d = brt(t); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); };
const ddmm = t => { const d = brt(t); return isNaN(d) ? '' : pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1); };
const wday = t => brt(t).getUTCDay();                       // dia da semana em Brasília (0 = domingo)
const ym = t => ymd(t).slice(0, 7);                         // mês em Brasília, 'AAAA-MM'
const brHour = () => brt(Date.now()).getUTCHours();
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMin = n => pad2(Math.floor(n / 60)) + ':' + pad2(n % 60);
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
const today = () => ymd(new Date());
const dayLabel = t => {
  const s = typeof t === 'string' && t.length === 10 ? t : ymd(t);
  if (s === today()) return 'Hoje';
  if (s === ymd(addDays(new Date(), 1))) return 'Amanhã';
  const d = parseYmd(s); return DOW[wday(d)] + ', ' + ddmm(d);
};
const ago = t => { const ts = Date.parse(t); if (isNaN(ts)) return 'agora'; const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'agora'; if (m < 60) return 'há ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h'; return ddmm(t); };

const KIND = {
  teleconsulta: { n: 'Teleconsulta', dur: 20 },
  retorno: { n: 'Retorno', dur: 15 },
  especialista: { n: 'Especialista', dur: 30 },
  visita: { n: 'Visita em casa', dur: 60 }
};
const APPT_ST = { agendada: ['Agendada', ''], confirmada: ['Confirmada', 'g'], realizada: ['Realizada', 'g'], cancelada: ['Cancelada', 'r'], falta: ['Falta', 'a'] };
const VIS_ST = { agendada: 'Agendada', a_caminho: 'Médico a caminho', em_atendimento: 'Em atendimento', concluida: 'Concluída', cancelada: 'Cancelada' };
const VIS_NEXT = { agendada: 'a_caminho', a_caminho: 'em_atendimento', em_atendimento: 'concluida' };
const VID_ST = { planejado: ['Planejado', ''], roteiro: ['Roteiro', ''], em_revisao: ['Em revisão médica', 'a'], aprovado: ['Aprovado', 'g'], publicado: ['Publicado', 'g'] };
const PLAN_FALLBACK = [
  { code: 'essencial', name: 'Essencial', price: 149.9, features: ['Plantão 24h com triagem', 'Médico de referência', 'Receitas e atestados digitais', 'Assistente de remédios', 'Desconto em especialistas'], limits: { dependents: 0, specialist_included: 0, visits_per_month: 0, specialist_price: 128 } },
  { code: 'familia', name: 'Família', price: 299.9, tag: 'Mais escolhido', features: ['Titular + até 3 dependentes', 'Tudo do Essencial', 'Pediatria no plano', 'Alerta de remédio para o cuidador'], limits: { dependents: 3, specialist_included: 0, visits_per_month: 0, specialist_price: 128 } },
  { code: 'casa', name: 'Casa', price: 499.9, features: ['Tudo do Família', '1 especialista por mês', 'Visitas médicas em casa', 'Prioridade no agendamento'], limits: { dependents: 3, specialist_included: 1, visits_per_month: 2, specialist_price: 128 } }
];

/* ---------------- banco: Supabase (projeto do Katalogu, tabelas medup_*) ---------------- */
const UUIDRE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COL = {
  medup_patients: 'patients', medup_subscriptions: 'subscriptions', medup_payments: 'payments', medup_doctors: 'doctors',
  medup_availability_rules: 'rules', medup_availability_exceptions: 'exceptions', medup_shifts: 'shifts',
  medup_appointments: 'appointments', medup_queue: 'queue', medup_documents: 'documents', medup_home_visits: 'visits',
  medup_medications: 'medications', medup_dose_logs: 'doses', medup_health_logs: 'health', medup_ai_messages: 'ai',
  medup_videos: 'videos', medup_activity: 'activity', medup_accounts: 'accounts', medup_rtc: 'rtc'
};
let D = null;                      // estado vindo do banco
const NET = { pending: [], busy: false, pulling: false, wseq: 0, online: true, err: null, synced: 0 };

function wsKey() {
  const q = new URLSearchParams(location.search).get('w');
  let k = null;
  try {
    if (q && UUIDRE.test(q)) { localStorage.setItem('medup-ws', q); return q; }
    k = localStorage.getItem('medup-ws');
    if (!k || !UUIDRE.test(k)) { k = newId(); localStorage.setItem('medup-ws', k); }
  } catch (e) { k = k || newId(); }
  return k;
}
/* Dois jeitos de acessar um ambiente:
   - dono: o aparelho que criou o ambiente guarda a chave (WS). Ela nunca sai dele.
   - membro: médico ou gestão convidado entra com e-mail e senha e usa uma sessão (AUTH.session).
   O link do médico leva só um convite (c=), que vale 24 h e dá acesso de médico. */
const QS = new URLSearchParams(location.search);
const PATH_C = (location.pathname.match(/^\/c\/([A-Za-z0-9]{10})\/?$/) || [])[1] || null;   // link curto: /c/K7P3QX9M2D
const normInv = c => !c ? null : /^[0-9a-f]{48}$/.test(c) ? c : /^[A-HJ-NP-Z2-9]{10}$/i.test(c) ? c.toUpperCase() : null;
const INVITE = (() => { const c = normInv(PATH_C || QS.get('c')); if (c) { try { sessionStorage.setItem('medup-inv', c); } catch (e) {} return c; } try { return sessionStorage.getItem('medup-inv'); } catch (e) { return null; } })();
let AUTH = (() => { try { const a = JSON.parse(localStorage.getItem('medup-sess') || 'null'); return a && a.session ? a : null; } catch (e) { return null; } })();
const MODE = (() => {
  let m;
  if (QS.get('w')) m = 'dono';
  else if (QS.get('c') || PATH_C) m = 'membro';
  else { try { m = sessionStorage.getItem('medup-modo') || localStorage.getItem('medup-modo'); } catch (e) {} }
  if (m !== 'dono' && m !== 'membro') m = AUTH ? 'membro' : 'dono';
  try { sessionStorage.setItem('medup-modo', m); localStorage.setItem('medup-modo', m); } catch (e) {}
  return m;
})();
const isMember = () => MODE === 'membro';
const needLogin = () => isMember() && !AUTH;
function setAuth(a) {
  AUTH = a && a.session ? { session: a.session, ws: a.ws, role: a.role, name: a.name, member: a.member } : null;
  try { if (AUTH) localStorage.setItem('medup-sess', JSON.stringify(AUTH)); else localStorage.removeItem('medup-sess'); } catch (e) {}
}
let WS = isMember() ? null : wsKey();

async function rpc(fn, args) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(MEDUP_CONFIG.supabaseUrl + '/rest/v1/rpc/' + fn, {
      method: 'POST', signal: ctl.signal,
      headers: { apikey: MEDUP_CONFIG.supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    const txt = await r.text();
    if (!r.ok) { let m = txt; try { m = JSON.parse(txt).message || txt; } catch (e) {} const er = new Error(m); er.status = r.status; throw er; }
    return txt ? JSON.parse(txt) : null;
  } finally { clearTimeout(tm); }
}
const cacheKey = () => 'medup-cache-' + (isMember() ? 'm-' + (AUTH ? AUTH.member : '') : WS);
function loadCache() { try { const r = localStorage.getItem(cacheKey()); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function saveCache() { try { if (D) localStorage.setItem(cacheKey(), JSON.stringify(D)); } catch (e) {} }
function applyState(s) {
  for (const k of Object.values(COL)) if (!Array.isArray(s[k])) s[k] = [];
  if (!Array.isArray(s.plans) || !s.plans.length) s.plans = PLAN_FALLBACK;
  D = s; saveCache();
}
async function pull(force) {
  if (NET.pending.length || NET.busy || (NET.pulling && !force)) return false;
  if (needLogin()) return false;
  const ws = WS, sess = AUTH && AUTH.session, seq = NET.wseq; NET.pulling = true;
  try {
    const rev = force || !D ? null : D.rev;
    const s = isMember() ? await rpc('medup_session_state', { p_session: sess, p_rev: rev }) : await rpc('medup_state', { p_key: ws, p_rev: rev });
    if (ws !== WS || sess !== (AUTH && AUTH.session)) return false;   // trocou de ambiente ou de sessão no meio
    NET.online = true; NET.err = null; NET.synced = Date.now();
    if (s && s.same) { onNet(); return false; }
    if (NET.pending.length || NET.busy || seq !== NET.wseq) { setTimeout(() => pull(false), 150); return false; }   // houve gravação local no meio: lê de novo
    applyState(s); onData(); onNet(); return true;
  } catch (e) {
    const msg = String(e.message || e);
    if (sess !== (AUTH && AUTH.session)) return false;   // resposta de uma sessão que já terminou (saiu no meio)
    if (isMember() && /sessão expirada|acesso removido/.test(msg)) { sessionEnded(msg); return false; }
    NET.online = false; NET.err = msg; onNet(); return false;
  }
  finally { NET.pulling = false; }
}
/* grava uma linha (otimista: muda na tela na hora e envia ao banco em fila) */
function put(table, row) {
  if (NATIVE && /medications|dose_logs/.test(table)) setTimeout(natSync, 0);
  if (table === 'medup_workspaces') D.notif = row.notif;
  else {
    const arr = D[COL[table]]; const i = arr.findIndex(x => x.id === row.id);
    if (row.deleted_at) { if (i >= 0) arr.splice(i, 1); }
    else if (i >= 0) Object.assign(arr[i], row);
    else { const n = new Date().toISOString(); arr.push(Object.assign({ created_at: n, issued_at: n, logged_at: n, started_at: n, paid_at: n }, row)); }
  }
  NET.wseq++; NET.pending.push([table, row]); saveCache(); flush();
}
const remove = (table, id) => put(table, { id, deleted_at: new Date().toISOString() });
async function flush() {
  if (NET.busy) return; NET.busy = true; onNet();
  while (NET.pending.length) {
    const [t, r] = NET.pending[0];
    try { await (isMember() ? rpc('medup_session_save', { p_session: AUTH && AUTH.session, p_table: t, p_row: r }) : rpc('medup_save', { p_key: WS, p_table: t, p_row: r })); NET.pending.shift(); NET.online = true; NET.err = null; }
    catch (e) {
      const msg = String(e.message || e);
      if (isMember() && /sessão expirada|acesso removido/.test(msg)) { NET.busy = false; sessionEnded(msg); return; }
      if (e.status && e.status < 500 && e.status !== 408 && e.status !== 429) {
        console.warn('MedUp: gravação recusada', t, msg); NET.pending.shift(); NET.wseq++; NET.refused = true;   // relê tudo do banco: desfaz a mudança na tela
        if (typeof localToast === 'function') { localToast(ui.role || 'p', 'Não foi possível salvar: ' + msg + '.'); if (typeof render === 'function') setTimeout(render, 0); }
        continue;
      }
      NET.online = false; NET.err = msg; NET.busy = false; onNet(); setTimeout(flush, 4000); return;
    }
  }
  NET.busy = false; onNet();
  if (NET.refused) { NET.refused = false; pull(true); } else pull(false);
}
function newWorkspace() {
  WS = newId();
  try { localStorage.setItem('medup-ws', WS); } catch (e) {}
  const u = new URL(location.href); if (u.searchParams.has('w')) { u.searchParams.set('w', WS); history.replaceState(null, '', u); }
  D = null; NET.pending = [];
}
/* chamada viva: quem esperou mais de 30 min sem ser atendido, ou consulta aberta há mais de 3 h,
   foi abandonada (app fechado, bateria). Some da fila e não conta na posição dos outros. */
const QWAIT_MAX = 30 * 60000, QCALL_MAX = 3 * 3600000;
const qLive = q => !!q && (q.status === 'aguardando' ? Date.now() - Date.parse(q.created_at) < QWAIT_MAX
  : q.status === 'em_consulta' ? Date.now() - Date.parse(q.started_at || q.created_at) < QCALL_MAX : false);
const shareLink = (extra = '') => SITE + location.pathname + '?w=' + WS + extra;   // link com a chave: só para o próprio dono
/* sessão de membro acabou (saiu, expirou ou o dono tirou o acesso): volta para a tela de login */
function sessionEnded(msg) {
  setAuth(null); D = null; NET.pending = []; NET.err = null;
  ui.login = Object.assign(ui.login || {}, { msg: msg || '' });
  if (typeof render === 'function') render();
}
/* convite de médico para uma chamada (o dono gera; o link não leva a chave) */
const INVS = {};
function docInviteLink(q) {
  const v = INVS[q.id];
  if (v && v.token && Date.now() - v.at < 20 * 3600000) return SITE + '/c/' + v.token;   // o convite já sabe qual é a chamada
  if (!v || (!v.busy && !v.token && Date.now() - v.at > 5000)) {
    INVS[q.id] = { busy: true, at: Date.now() };
    rpc('medup_invite', { p_key: WS, p_role: 'medico', p_queue: q.id })
      .then(r => { INVS[q.id] = { token: r.token, at: Date.now() }; })
      .catch(e => { INVS[q.id] = { err: String(e.message || e), at: Date.now() }; })
      .then(() => { if (typeof softRender === 'function') softRender(); });
  }
  return null;
}
async function memberInvite(role) {    // convite sem chamada (gestão chama médicos ou gestores)
  const r = await rpc('medup_invite', { p_key: WS, p_role: role, p_queue: null });
  return SITE + '/c/' + r.token;
}

/* ---------------- regras de negócio ---------------- */
const me = () => D.patients.find(p => p.relation === 'titular') || { id: null, name: 'Marina Costa', age: 34 };
const firstName = n => String(n || '').split(' ')[0];
const deps = () => { const m = me(); return D.patients.filter(p => p.titular_id && p.titular_id === m.id); };
const familyNames = () => [me().name].concat(deps().map(d => d.name));
const plans = () => (D && D.plans && D.plans.length ? D.plans : PLAN_FALLBACK);
const planBy = c => plans().find(p => p.code === c);
const mainSub = () => D.subscriptions.find(s => s.is_main && s.status === 'ativa');
const planCode = () => { const s = mainSub(); return s ? s.plan_code : null; };
const lim = k => { const p = planBy(planCode()); return p && p.limits ? Number(p.limits[k] || 0) : 0; };
const docById = id => D.doctors.find(d => d.id === id);
const refDoc = () => D.doctors.find(d => d.role === 'referencia') || D.doctors[0];
const docAvail = () => { const h = refDoc(); return !!(h && h.online); };
const specialists = () => D.doctors.filter(d => d.role === 'especialista' && d.status === 'ativo');
const plantonistas = () => D.doctors.filter(d => d.status === 'ativo' && (d.role === 'plantao' || d.role === 'referencia'));
const crmTxt = d => d ? 'CRM-' + (d.uf || 'MA') + ' ' + (d.crm || '—') + (d.rqe ? ' · RQE ' + d.rqe : '') + ' (exemplo)' : '';

function notify(to, txt) { put('medup_workspaces', { notif: { id: Date.now() + Math.floor(Math.random() * 1000), to, txt } }); }
function log(txt) { put('medup_activity', { id: newId(), txt: String(txt).slice(0, 290) }); }

/* agenda: horários livres de um médico num dia, a partir das regras semanais */
function busyRanges(docId, dayStr) {
  const out = [];
  D.appointments.filter(a => a.doctor_id === docId && a.status !== 'cancelada' && ymd(a.starts_at) === dayStr)
    .forEach(a => { const s = Date.parse(a.starts_at); out.push([s, s + a.duration_min * 60000]); });
  D.exceptions.filter(e => e.doctor_id === docId && e.day === dayStr)
    .forEach(e => { out.push(e.start_time ? [at(dayStr, e.start_time).getTime(), at(dayStr, e.end_time || '23:59').getTime()] : [at(dayStr, '00:00').getTime(), at(dayStr, '23:59').getTime()]); });
  D.shifts.filter(s => s.doctor_id === docId).forEach(s => out.push([Date.parse(s.starts_at), Date.parse(s.ends_at)]));
  return out;
}
function freeSlots(doc, dayStr, kinds) {
  const wd = wday(parseYmd(dayStr)), busy = busyRanges(doc.id, dayStr), min = Date.now() + 30 * 60000, seen = {}, out = [];
  D.rules.filter(r => r.doctor_id === doc.id && r.weekday === wd && kinds.includes(r.kind)).forEach(r => {
    const dur = KIND[r.kind].dur;
    for (let m = toMin(r.start_time); m + dur <= toMin(r.end_time); m += dur) {
      const s = at(dayStr, fromMin(m)).getTime(), e = s + dur * 60000;
      if (s < min || seen[m]) continue;
      if (busy.some(b => b[0] < e && b[1] > s)) continue;
      seen[m] = 1; out.push({ t: fromMin(m), kind: r.kind, dur });
    }
  });
  return out.sort((a, b) => toMin(a.t) - toMin(b.t));
}
function daysWithSlots(doc, kinds, n = 6) {
  const out = [];
  for (let i = 0; i < 21 && out.length < n; i++) {
    const d = ymd(addDays(new Date(), i)), s = freeSlots(doc, d, kinds);
    if (s.length) out.push({ day: d, slots: s });
  }
  return out;
}
const myAppts = () => { const f = familyNames(); return D.appointments.filter(a => f.includes(a.patient_name)); };
const specIncludedLeft = () => {
  const inc = lim('specialist_included'); if (!inc) return 0;
  const mes = ym(Date.now()), used = myAppts().filter(a => a.kind === 'especialista' && a.status !== 'cancelada' && ym(a.created_at) === mes).length;
  return Math.max(0, inc - used);
};

/* remédios: doses do dia, adesão e estoque */
const myMeds = () => { const f = familyNames(); return D.medications.filter(m => m.active && f.includes(m.patient_name)); };
function doseLog(med, sched) { return D.doses.find(l => l.medication_id === med.id && Math.abs(Date.parse(l.scheduled_at) - sched) < 60000); }
function doseState(med, sched, l) {
  const now = Date.now();
  if (l && l.status === 'tomei') return 'tomei';
  if (l && l.status === 'pulada') return 'pulada';
  if (l && l.status === 'adiada' && Date.parse(l.snooze_until) > now) return 'adiada';
  if (sched > now) return 'pendente';
  return now - sched > 90 * 60000 && !(l && l.status === 'adiada') ? 'perdida' : 'agora';
}
function dosesOn(dayStr, meds = myMeds()) {
  const out = [];
  meds.forEach(m => (m.times || []).forEach(t => {
    const sched = at(dayStr, t).getTime();
    if (sched < Date.parse(m.created_at) - 60000) return;
    const l = doseLog(m, sched);
    out.push({ med: m, time: t, sched, log: l, state: doseState(m, sched, l) });
  }));
  return out.sort((a, b) => a.sched - b.sched);
}
function adherence(days = 7, meds = myMeds()) {
  let exp = 0, ok = 0; const lim0 = Date.now() - 90 * 60000;
  for (let i = 0; i < days; i++) {
    dosesOn(ymd(addDays(new Date(), -i)), meds).forEach(d => {
      if (d.sched > lim0 && d.state !== 'tomei' && d.state !== 'pulada') return;
      exp++; if (d.state === 'tomei') ok++;
    });
  }
  return exp ? Math.round(ok / exp * 100) : null;
}
function nextDose() {
  const t = dosesOn(today()).find(d => ['agora', 'adiada', 'pendente'].includes(d.state));
  if (t) return t;
  return dosesOn(ymd(addDays(new Date(), 1)))[0] || null;
}
const stockDays = m => (m.stock == null ? null : Math.floor(m.stock / Math.max(1, (m.times || []).length * (m.per_dose || 1))));
