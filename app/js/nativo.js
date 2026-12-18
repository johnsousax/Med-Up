/* MedUp — app Android (APK): alarme de remédio de verdade.
   No navegador este arquivo não faz nada. Dentro do APK (Capacitor), cada dose dos próximos dias vira
   um alarme do próprio Android (AlarmManager exato, acorda o celular em repouso), com o toque do MedUp
   (res/raw/medup_toque.ogg, ~20 s crescendo) e os botões "Tomei" e "Lembrar em 15 min".
   Funciona com o app fechado e sem internet: o celular guarda os alarmes. */
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const SITE = NATIVE ? 'https://medup-eight.vercel.app' : location.origin;   // endereço público (links e /api)
const LN = () => (NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
const NAT = { ready: false, perm: null, exact: null, sig: '', timer: 0, ids: [] };
const NAT_CH = 'medup-remedios-v1', NAT_DAYS = 7, NAT_MAX = 400;

// id inteiro estável por remédio + horário de dose (o Android pede número)
function natId(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (Math.abs(h) % 2000000000) + 1000; }

async function natSetup() {
  const L = LN(); if (!L || NAT.ready) return;
  NAT.ready = true;
  try {
    await L.createChannel({ id: NAT_CH, name: 'Remédios', description: 'Hora de tomar o remédio (toque do MedUp)', importance: 5, visibility: 1, sound: 'medup_toque.ogg', vibration: true, lights: true, lightColor: '#1A4FF0' });
    await L.registerActionTypes({ types: [{ id: 'dose', actions: [{ id: 'tomei', title: 'Tomei' }, { id: 'adiar', title: 'Lembrar em 15 min' }] }] });
    L.addListener('localNotificationActionPerformed', ev => natAction(ev));
    const p = await L.checkPermissions(); NAT.perm = p && p.display;
    try { const e = await L.checkExactNotificationSetting(); NAT.exact = e && e.exact_alarm; } catch (e) { NAT.exact = null; }
  } catch (e) { console.warn('alarme nativo', e); }
  natSync(true);
}

// pede notificação e (Android 12) "Alarmes e lembretes"
async function natAsk() {
  const L = LN(); if (!L) return false;
  await natSetup();
  try { const r = await L.requestPermissions(); NAT.perm = r && r.display; } catch (e) {}
  try {
    const e = await L.checkExactNotificationSetting(); NAT.exact = e && e.exact_alarm;
    if (NAT.exact && NAT.exact !== 'granted') { const r = await L.changeExactNotificationSetting(); NAT.exact = r && r.exact_alarm; }
  } catch (e) {}
  natSync(true);
  return NAT.perm === 'granted';
}

// remarca tudo quando os remédios mudam (só o que é do paciente deste aparelho)
function natSync(force) {
  if (!LN() || !NAT.ready) return;
  clearTimeout(NAT.timer);
  NAT.timer = setTimeout(() => natSyncNow(force), 1200);
}
async function natSyncNow(force) {
  const L = LN(); if (!L || !D || isMember() || NAT.perm !== 'granted') return;
  const meds = planCode() ? myMeds().filter(m => m.active !== false && !m.deleted_at) : [];
  const now = Date.now(), list = [];
  for (let i = 0; i < NAT_DAYS && list.length < NAT_MAX; i++) {
    dosesOn(ymd(addDays(new Date(), i)), meds).forEach(d => {
      if (d.state === 'adiada' && d.log && Date.parse(d.log.snooze_until) > now + 5000) {   // "Adiar 15 min" também toca no celular
        list.push({ id: natId(d.med.id + '|' + d.sched + '|adiada'), channelId: NAT_CH, actionTypeId: 'dose', title: 'Lembrete · ' + d.med.name,
          body: [d.med.dose, 'das ' + d.time].filter(Boolean).join(' · '), schedule: { at: new Date(Date.parse(d.log.snooze_until)), allowWhileIdle: true },
          smallIcon: 'ic_stat_medup', iconColor: '#1A4FF0', autoCancel: true, extra: { m: d.med.id, t: d.sched } });
        return;
      }
      if (d.sched <= now + 15000 || ['tomei', 'pulada'].includes(d.state)) return;
      list.push({
        id: natId(d.med.id + '|' + d.sched), channelId: NAT_CH, actionTypeId: 'dose',
        title: 'Hora do remédio · ' + d.med.name,
        body: [d.med.dose, 'às ' + d.time, d.med.patient_name && d.med.patient_name !== me().name ? 'para ' + d.med.patient_name : '', d.med.notes].filter(Boolean).join(' · ').slice(0, 160),
        schedule: { at: new Date(d.sched), allowWhileIdle: true },
        smallIcon: 'ic_stat_medup', iconColor: '#1A4FF0', autoCancel: true,
        extra: { m: d.med.id, t: d.sched }
      });
    });
  }
  const sig = JSON.stringify(list.map(n => [n.id, n.title, n.body]));
  if (!force && sig === NAT.sig) return;
  try {
    const pend = await L.getPending();
    const old = ((pend && pend.notifications) || []).map(n => ({ id: n.id }));
    if (old.length) await L.cancel({ notifications: old });
    if (list.length) await L.schedule({ notifications: list });
    NAT.sig = sig; NAT.ids = list.map(n => n.id);
  } catch (e) { console.warn('agendar alarmes', e); }
}

// botões da notificação e toque nela
function natAction(ev) {
  const n = ev && ev.notification, x = (n && n.extra) || {}, a = ev && ev.actionId;
  const run = () => {
    const med = D && D.medications.find(m => m.id === x.m); if (!med) return;
    if (a === 'tomei') act('dose', { v: 'tomei', m: med.id, t: String(x.t) });
    else if (a === 'adiar') act('dose', { v: 'adiada', m: med.id, t: String(x.t) });   // a remarcação agenda o lembrete
    else { ui.role = 'p'; if (ui.p.s !== 'home') ui.p.s = 'home'; openAlarm(med, Number(x.t)); render(); }
  };
  if (D) run(); else setTimeout(run, 1500);
}

// "Testar alarme" no APK: toca de verdade em 10 s (dá tempo de bloquear a tela)
async function natTest(med, sched) {
  const L = LN(); if (!L) return false;
  if (NAT.perm !== 'granted' && !(await natAsk())) { localToast('p', 'Sem permissão de notificação. Ative em Configurações > Apps > MedUp.'); render(); return true; }
  await L.schedule({ notifications: [{ id: 999001, channelId: NAT_CH, actionTypeId: 'dose', title: 'Hora do remédio · ' + med.name, body: [med.dose, 'teste do alarme'].filter(Boolean).join(' · '), schedule: { at: new Date(Date.now() + 10000), allowWhileIdle: true }, smallIcon: 'ic_stat_medup', iconColor: '#1A4FF0', extra: { m: med.id, t: sched } }] });
  localToast('p', 'O alarme toca em 10 segundos. Pode bloquear a tela.'); render();
  return true;
}

// APK: avisa (uma vez por versão) quando o site tem versão mais nova que a de dentro do app
function natUpdCheck() {
  fetch(SITE + '/js/config.js?u=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => {
    const m = /version:\s*'([^']+)'/.exec(t); if (!m || m[1] === MEDUP_CONFIG.version || NAT.warned === m[1]) return;
    NAT.warned = m[1]; localToast(ui.role, 'Nova versão do app (' + m[1] + '). Baixe em ' + SITE.replace('https://', '') + '/apk'); render();
  }).catch(() => {});
}
