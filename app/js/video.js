/* MedUp — videochamada de teste (WebRTC ponto a ponto).
   Sinalização: o médico grava a oferta (SDP) em medup_rtc e o paciente grava a resposta,
   pelo mesmo medup_save do resto do app. Áudio e vídeo vão direto entre os aparelhos.
   Na versão real isso é trocado por um provedor de vídeo (Daily, LiveKit ou Agora), que
   inclui servidor de retransmissão (TURN) para redes que bloqueiam a conexão direta. */
'use strict';

const RTC = { p: null, d: null, tries: {} };
const MEDIA = { p: null, d: null };
const rtcRow = qid => (D && D.rtc ? D.rtc.find(r => r.queue_id === qid) : null);
const rtcSupported = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
/* Servidores para os aparelhos se acharem. STUN resolve quando os dois estão em redes "abertas";
   em redes diferentes (4G com NAT da operadora) quase sempre precisa de retransmissão (TURN).
   TURN vem de MEDUP_CONFIG.turn (fixo) ou MEDUP_CONFIG.turnApi (endereço que devolve as credenciais, ex.: Metered). */
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const ICE = { list: null, p: null, at: 0, ok: false };
const iceBase = () => STUN.concat(MEDUP_CONFIG.turn ? [].concat(MEDUP_CONFIG.turn) : []);
function loadIce() {
  if (!MEDUP_CONFIG.turnApi) { if (!ICE.list) { ICE.list = iceBase(); ICE.p = Promise.resolve(ICE.list); } return ICE.p; }
  if (ICE.p && Date.now() - ICE.at < (ICE.ok ? 3600e3 : 60e3)) return ICE.p;   // renova as credenciais a cada hora
  const ctl = window.AbortController ? new AbortController() : null, to = setTimeout(() => { if (ctl) ctl.abort(); }, 4000);
  ICE.at = Date.now();
  ICE.p = fetch((NATIVE ? SITE : '') + MEDUP_CONFIG.turnApi, ctl ? { signal: ctl.signal } : {}).then(r => (r.ok ? r.json() : [])).catch(() => [])
    .then(extra => { clearTimeout(to); extra = Array.isArray(extra) ? extra : (extra && extra.iceServers) || []; ICE.ok = extra.length > 0; ICE.list = iceBase().concat(extra); return ICE.list; });
  return ICE.p;
}
const iceServers = () => ICE.list || iceBase();
/* quantos caminhos de rede cada lado ofereceu (host = rede local, srflx = internet direta, relay = retransmissão) */
function candTypes(sdp) {
  const t = { host: 0, srflx: 0, prflx: 0, relay: 0 };
  String(sdp || '').replace(/a=candidate:[^\r\n]* typ (host|srflx|prflx|relay)/g, (m, k) => { t[k]++; return m; });
  return t;
}
/* descrição pronta para o banco (coluna de até 18 mil caracteres): se o aparelho gerar muitos caminhos, tira os TCP */
function packDesc(desc) {
  let sdp = desc.sdp;
  if (sdp.length > 14000) sdp = sdp.split('\r\n').filter(l => !(l.indexOf('a=candidate:') === 0 && / tcp /i.test(l))).join('\r\n');
  return { type: desc.type, sdp };
}
const devInfo = () => navigator.userAgent.slice(0, 160);
async function getMedia(side) {
  const m = MEDIA[side];
  if (m && m.getTracks().some(t => t.readyState === 'live')) return m;
  let s;
  try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } }, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { s = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  s.getVideoTracks().forEach(t => { try { t.contentHint = 'motion'; } catch (e) {} });   // rosto em movimento: prefere fluidez a nitidez
  MEDIA[side] = s; applyMute(side); return s;
}
function applyMute(side) {
  const s = MEDIA[side], st = ui[side]; if (!s) return;
  s.getAudioTracks().forEach(t => { t.enabled = st.mic !== false; });
  s.getVideoTracks().forEach(t => { t.enabled = st.cam !== false; });
}
function waitIce(pc) {
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const f = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', f); res(); } };
    pc.addEventListener('icegatheringstatechange', f); setTimeout(res, 3000);
  });
}
function newSession(side, qid) {
  const s = { side, qid, pc: new RTCPeerConnection({ iceServers: iceServers(), bundlePolicy: 'max-bundle' }), remote: new MediaStream(), state: 'preparando', err: null, n: null, applied: false };
  s.pc.ontrack = e => { if (!s.remote.getTracks().includes(e.track)) s.remote.addTrack(e.track); attachVideos(); };
  s.pc.onconnectionstatechange = () => {
    s.state = s.pc.connectionState;
    if (s.state === 'failed') {
      s.err = 'O vídeo não conectou nesta rede. Tentando de novo…';
      const t = RTC.tries[qid] = (RTC.tries[qid] || 0) + 1;     // médico tenta sozinho até 3 vezes
      if (side === 'd' && t <= 3) setTimeout(() => { if (RTC.d === s) rtcStartDoctor(qid); }, 2500);
      else {
        const a = candTypes(s.pc.localDescription && s.pc.localDescription.sdp), b = candTypes(s.pc.remoteDescription && s.pc.remoteDescription.sdp);
        s.err = !a.relay && !b.relay
          ? 'O vídeo não passou entre as duas redes (ex.: 4G e Wi-Fi de casa). Falta o servidor de retransmissão. No mesmo Wi-Fi funciona.'
          : 'O vídeo não conectou nesta rede. Toque em Reconectar.';
      }
    }
    if (s.state === 'connected') { s.err = null; RTC.tries[qid] = 0; clearTimeout(s.discT); }
    if (s.state === 'disconnected' && side === 'd') { clearTimeout(s.discT); s.discT = setTimeout(() => { if (RTC.d === s && s.pc.connectionState === 'disconnected') rtcStartDoctor(qid); }, 8000); }
    rtcStatusPaint(); attachVideos();
  };
  RTC[side] = s; return s;
}
function rtcStop(side, keepMedia) {
  const s = RTC[side];
  if (s) { try { s.pc.close(); } catch (e) {} RTC[side] = null; }
  if (!keepMedia && MEDIA[side]) { MEDIA[side].getTracks().forEach(t => t.stop()); MEDIA[side] = null; }
}
/* Qualidade que se adapta à internet. Cada lado mede o próprio envio a cada 2 s (perda, atraso e banda
   que a rede deixa) e desce ou sobe um degrau. O áudio tem prioridade; no pior caso o vídeo pausa e a voz segue. */
const QLV = [
  { br: 600000, scale: 1, fps: 24 },
  { br: 350000, scale: 1.5, fps: 20 },
  { br: 180000, scale: 2, fps: 15 },
  { br: 0, off: true }                                        // só áudio
];
async function rtcSetLevel(s, lv) {
  s.q = lv; s.qAt = Date.now();
  for (const snd of s.pc.getSenders()) {
    if (!snd.track) continue;
    try {
      const pr = snd.getParameters(); if (!pr.encodings || !pr.encodings.length) pr.encodings = [{}];
      if (snd.track.kind === 'audio') { pr.encodings[0].priority = 'high'; pr.encodings[0].networkPriority = 'high'; pr.encodings[0].maxBitrate = 48000; }
      else {
        const L = QLV[lv];
        pr.encodings[0].active = !L.off; pr.encodings[0].priority = 'low'; pr.encodings[0].networkPriority = 'low';
        if (!L.off) { pr.encodings[0].maxBitrate = L.br; pr.encodings[0].scaleResolutionDownBy = L.scale; pr.encodings[0].maxFramerate = L.fps; }
        pr.degradationPreference = 'maintain-framerate';
      }
      await snd.setParameters(pr);
    } catch (e) { /* navegador sem esse ajuste: segue na qualidade padrão */ }
  }
  rtcStatusPaint();
}
async function rtcQuality(s) {
  if (!s || s.state !== 'connected' || s.qBusy || Date.now() - (s.qCheck || 0) < 2000) return;
  s.qBusy = true; s.qCheck = Date.now();
  try {
    const st = await s.pc.getStats(); let lost = 0, rtt = 0, avail = 0, outB = 0, outT = 0;
    st.forEach(r => {
      if (r.type === 'remote-inbound-rtp' && r.kind === 'video') { lost = Math.max(lost, r.fractionLost || 0); rtt = Math.max(rtt, r.roundTripTime || 0); }
      if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') { avail = r.availableOutgoingBitrate || 0; rtt = Math.max(rtt, r.currentRoundTripTime || 0); }
      if (r.type === 'outbound-rtp' && r.kind === 'video') { outB = r.bytesSent || 0; outT = r.timestamp || 0; }
    });
    const lv = s.q || 0, cur = QLV[lv], since = Date.now() - (s.qAt || 0);
    const ruim = lost > 0.08 || rtt > 0.6 || (avail && cur.br && avail < cur.br * 0.7) || (avail && avail < 90000);
    const bom = lost < 0.02 && rtt < 0.35 && (!avail || lv === 0 || avail > QLV[lv - 1].br * 1.3);
    s.qGood = bom ? (s.qGood || 0) + 1 : 0;
    if (ruim && lv < QLV.length - 1 && since > 4000) await rtcSetLevel(s, lv + 1);
    else if (lv > 0 && s.qGood >= 4 && since > 10000) { s.qGood = 0; await rtcSetLevel(s, lv - 1); }
    s.qStat = { lost, rtt, avail, outB, outT };
  } catch (e) {}
  s.qBusy = false;
}
/* médico: cria a oferta */
async function rtcStartDoctor(qid) {
  if (!rtcSupported()) return;
  const tok = RTC.dTok = (RTC.dTok || 0) + 1;
  await loadIce();
  if (RTC.dTok !== tok) return;
  rtcStop('d', true);
  const s = newSession('d', qid);
  let media = null;
  try { media = await getMedia('d'); } catch (e) { s.err = 'Câmera e microfone bloqueados. Libere nas permissões do navegador.'; }
  if (RTC.d !== s) return;
  try {
    if (media) media.getTracks().forEach(t => s.pc.addTrack(t, media));
    else { s.pc.addTransceiver('video', { direction: 'recvonly' }); s.pc.addTransceiver('audio', { direction: 'recvonly' }); }
    await s.pc.setLocalDescription(await s.pc.createOffer());
    rtcSetLevel(s, 0);
    await waitIce(s.pc);
  } catch (e) { console.warn('MedUp vídeo:', e); if (RTC.d === s) { s.err = 'Não foi possível iniciar o vídeo neste aparelho. Toque em Reconectar.'; rtcStatusPaint(); } return; }
  if (RTC.d !== s) return;
  const desc = packDesc(s.pc.localDescription);
  s.n = newId(); s.state = 'aguardando o paciente';
  put('medup_rtc', { id: qid, queue_id: qid, offer: JSON.stringify({ n: s.n, sdp: desc, net: candTypes(desc.sdp), dev: devInfo() }), answer: null });
  attachVideos(); rtcStatusPaint();
}
/* paciente: responde à oferta */
async function rtcAnswer(qid, row) {
  let o; try { o = JSON.parse(row.offer); } catch (e) { return; }
  const cur = RTC.p;
  if (cur && (cur.n === o.n || cur.busy)) return;
  rtcStop('p', true);
  const s = newSession('p', qid); s.n = o.n; s.busy = true; s.sid = newId();
  let media = null;
  try { media = await getMedia('p'); } catch (e) { s.err = 'Câmera e microfone bloqueados. Libere nas permissões do navegador.'; }
  if (RTC.p !== s) return;
  try {
    await s.pc.setRemoteDescription(o.sdp);
    if (media) media.getTracks().forEach(t => s.pc.addTrack(t, media));
    await s.pc.setLocalDescription(await s.pc.createAnswer());
    rtcSetLevel(s, 0);
    await waitIce(s.pc);
  } catch (e) { console.warn('MedUp vídeo:', e); s.err = 'Não foi possível iniciar o vídeo.'; s.busy = false; rtcStatusPaint(); return; }
  if (RTC.p !== s) return;
  const desc = packDesc(s.pc.localDescription);
  put('medup_rtc', { id: row.id, answer: JSON.stringify({ n: o.n, sid: s.sid, sdp: desc, net: candTypes(desc.sdp), dev: devInfo() }) });
  s.busy = false; s.state = 'conectando'; attachVideos(); rtcStatusPaint();
}
/* roda a cada segundo: liga as pontas conforme o banco */
async function rtcTick() {
  if (!D || !rtcSupported()) return;
  rtcQuality(RTC.d); rtcQuality(RTC.p);
  const sd = RTC.d;
  if (sd) {
    const q = D.queue.find(x => x.id === sd.qid);
    if (!q || ['finalizada', 'cancelada'].includes(q.status)) rtcStop('d');
    else if (!sd.applied && sd.pc.signalingState === 'have-local-offer') {
      const row = rtcRow(q.id);
      if (row && row.answer) { try { const a = JSON.parse(row.answer); if (a.n === sd.n) { sd.applied = true; sd.ansSid = a.sid; await sd.pc.setRemoteDescription(a.sdp); sd.state = 'conectando'; rtcStatusPaint(); } } catch (e) { console.warn('MedUp vídeo:', e); } }
    } else if (sd.applied && !sd.restarting) {
      const row = rtcRow(q.id); let a = null; try { a = row && row.answer && JSON.parse(row.answer); } catch (e) {}
      if (a && a.n === sd.n && a.sid && sd.ansSid && a.sid !== sd.ansSid) { sd.restarting = true; rtcStartDoctor(q.id); }   // paciente recarregou a página
    }
  }
  else if (MEDIA.d && ui.d.s !== 'call') rtcStop('d');
  const q = ui.p.curQ && D.queue.find(x => x.id === ui.p.curQ);
  if (q && ['aguardando', 'em_consulta'].includes(q.status)) loadIce();          // já deixa a retransmissão pronta
  if (q && q.status === 'em_consulta') { const row = rtcRow(q.id); if (row && row.offer && ICE.list) rtcAnswer(q.id, row); }
  else if ((!q || ['finalizada', 'cancelada'].includes(q.status)) && (RTC.p || MEDIA.p)) rtcStop('p');
}
const RTC_TXT = { preparando: 'Preparando câmera…', 'aguardando o paciente': 'Aguardando o paciente entrar…', new: 'Conectando vídeo…', conectando: 'Conectando vídeo…', connecting: 'Conectando vídeo…', connected: 'Vídeo conectado', disconnected: 'Conexão instável…', failed: 'Vídeo não conectou', closed: 'Chamada encerrada' };
function rtcStatusText(side) {
  const s = RTC[side];
  if (!rtcSupported()) return 'Este navegador não faz videochamada';
  if (!s) {
    if (side === 'p') { const q = typeof myQ === 'function' ? myQ() : null; return q && q.auto ? 'Atendimento simulado, sem vídeo do médico' : 'Aguardando o médico abrir o vídeo…'; }
    return 'Vídeo desligado';
  }
  if (!s.err && s.state === 'connected' && s.q === 3) return 'Internet fraca: só áudio por enquanto';
  if (!s.err && s.state === 'connected' && s.q >= 1) return 'Internet fraca: qualidade reduzida';
  return s.err || RTC_TXT[s.state] || 'Conectando vídeo…';
}
function rtcStatusPaint() {
  ['p', 'd'].forEach(side => document.querySelectorAll('.rtcst[data-side="' + side + '"]').forEach(e => {
    const s = RTC[side]; e.textContent = rtcStatusText(side); e.classList.toggle('ok', !!(s && s.state === 'connected')); e.classList.toggle('bad', !!(s && s.err));
  }));
}
function attachVideos() {
  ['p', 'd'].forEach(side => {
    const s = RTC[side], rv = document.getElementById('rv-' + side), lv = document.getElementById('lv-' + side);
    if (rv) {
      const want = s && s.remote.getTracks().length ? s.remote : null;
      if (rv.srcObject !== want) rv.srcObject = want;
      if (want && rv.paused) rv.play().catch(() => { const b = document.getElementById('tap-' + side); if (b) b.hidden = false; });
      rv.classList.toggle('on', !!(want && s.state === 'connected' && s.remote.getVideoTracks().some(t => t.readyState === 'live')));
    }
    if (lv) {
      const m = MEDIA[side];
      if (lv.srcObject !== m) lv.srcObject = m;
      if (m && lv.paused) lv.play().catch(() => {});
      lv.classList.toggle('on', !!(m && m.getVideoTracks().some(t => t.enabled && t.readyState === 'live')));
    }
  });
  rtcStatusPaint();
}
function videoStage(side, name, avatarHtml) {
  return `<div class="vstage"><div class="vfall">${avatarHtml}<div class="vname">${esc(name)}</div></div>
  <video id="rv-${side}" class="rv" autoplay playsinline></video>
  <div class="lvph">${MEDIA[side] ? 'Câmera desligada' : 'Você'}</div><video id="lv-${side}" class="lv" autoplay playsinline muted></video>
  <button class="tapsound" id="tap-${side}" data-a="rtc-play" data-v="${side}" hidden>Toque para ativar o som</button>
  <div class="rtcst" data-side="${side}">${esc(rtcStatusText(side))}</div></div>`;
}
