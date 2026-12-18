/* MedUp — app do paciente (assinatura, plantão, agenda, remédios, vídeo do dia, família, documentos) */
'use strict';

function pBar(title, back = true) {
  return `<div class="top">${back ? `<button class="back" data-a="p-back" aria-label="Voltar">${I('back')}</button>` : ''}<h2>${esc(title)}</h2></div>`;
}
function pTabs() {
  const T = [['home', 'Início', 'home'], ['meds', 'Remédios', 'pill'], ['agenda', 'Agenda', 'cal'], ['docs', 'Documentos', 'doc'], ['perfil', 'Perfil', 'user']];
  return `<div class="tabbar">${T.map(([k, t, ic]) => `<button data-a="p-tab" data-v="${k}" class="${ui.p.tab === k ? 'on' : ''}">${I(ic)}${t}</button>`).join('')}</div>`;
}
function pGo(s, patch) { const p = ui.p; p.prev.push(p.s); p.s = s; Object.assign(p, patch || {}); }

/* ---------- boas-vindas, planos, pagamento ---------- */
function sPWelcome() {
  return `<div class="body"><div class="pad" style="padding-top:14px;display:flex;flex-direction:column;min-height:100%">
 <div class="brand" style="color:var(--ink)"><svg viewBox="0 0 120 120"><use href="#mark"/></svg><span class="wm">med<b>up</b></span></div>
 <div style="margin-top:30px"><span class="chip">${I('shield', '')}Médico por assinatura</span>
 <h1 style="margin-top:16px;font-size:36px">Seu médico,<br><span style="color:var(--blue)">a qualquer hora</span><br>e em casa.</h1>
 <p class="muted" style="margin-top:14px;font-size:16px;line-height:1.5">Médico de cabeceira, plantão 24h por vídeo, especialistas, visita em casa e um assistente que lembra seus remédios na hora certa.</p></div>
 <div class="col" style="margin-top:24px">
  ${[['clock', 'Plantão 24h', 'Fale com um médico em minutos'], ['pill', 'Assistente de remédios', 'Alarme, estoque e dúvidas do dia a dia'], ['house', 'Visita em casa', 'O médico vai até você']].map(([ic, t, s]) => `<div class="row"><div class="ico">${I(ic)}</div><div><h3>${t}</h3><div class="muted sm">${s}</div></div></div>`).join('')}
 </div>
 <div class="col" style="margin-top:auto;padding-top:24px;gap:10px"><button class="btn" data-a="p-go" data-s="signup">${I('user-plus')}Criar minha conta</button>
 <button class="btn ghost" data-a="p-go" data-s="plans">Ver demonstração pronta (Marina)</button>
 <div class="muted xs" style="text-align:center;margin-top:4px">Protótipo de demonstração · use dados fictícios</div></div></div></div>`;
}
function planCard(code, opts = {}) {
  const P = planBy(code), on = ui.p.sel === code, dark = code === 'casa';
  return `<button class="plan ${on ? 'on' : ''} ${dark ? 'dark' : ''}" data-a="pickplan" data-v="${code}">
 ${P.tag ? `<span class="tag">${esc(P.tag)}</span>` : ''}
 <div class="row sp"><h3 style="font-size:19px">${esc(P.name)}</h3>${opts.current ? '<span class="chip g">Plano atual</span>' : ''}</div>
 <div class="pr">${money(P.price)}<small> /mês</small></div>
 <ul>${(P.features || []).map(f => `<li>${I('check')}${esc(f)}</li>`).join('')}</ul></button>`;
}
function sPPlans() {
  const cur = planCode(), changing = !!cur;
  if (!ui.p.sel) ui.p.sel = cur || 'familia';
  const sel = planBy(ui.p.sel);
  return `<div class="body"><div style="padding-top:6px">${pBar(changing ? 'Alterar plano' : 'Escolha seu plano', !!ui.p.prev.length)}</div>
 <div class="pad col" style="gap:16px;padding-top:0">
 <p class="muted sm">Sem fidelidade. Cancele quando quiser pelo app.</p>
 ${plans().map(p => planCard(p.code, { current: cur === p.code })).join('')}
 <button class="btn" ${changing && ui.p.sel === cur ? 'disabled' : ''} data-a="plan-next">${changing ? 'Confirmar troca para ' + esc(sel.name) : 'Continuar com ' + esc(sel.name)}</button>
 <div class="muted xs" style="text-align:center">O MedUp é um serviço de assinatura de cuidado médico, não é plano de saúde.</div>
 </div></div>`;
}
function sPPay() {
  const P = planBy(ui.p.sel), m = ui.p.payMethod || 'pix';
  return `<div class="body"><div style="padding-top:6px">${pBar('Pagamento')}</div><div class="pad col" style="gap:16px;padding-top:0">
 <div class="card row sp"><div><div class="muted sm">Plano</div><h3 style="font-size:19px">${esc(P.name)}</h3></div><div style="text-align:right"><div class="muted sm">Mensal</div><h3 style="font-size:19px">${money(P.price)}</h3></div></div>
 <div class="opts">${[['pix', 'Pix Automático'], ['cartao', 'Cartão'], ['boleto', 'Boleto']].map(([k, t]) => `<button class="opt ${m === k ? 'on' : ''}" data-a="paymethod" data-v="${k}">${t}</button>`).join('')}</div>
 ${m === 'pix' ? `<div class="card col" style="align-items:center;gap:14px;padding:22px">
  <div class="chip">${I('qr', '')}Pix Automático</div>
  <div class="paper" style="padding:12px"><div class="qr" style="width:150px;height:150px;background:repeating-conic-gradient(var(--ink) 0 25%,#fff 0 50%) 0 0/21px 21px;border-radius:8px"></div></div>
  <div class="muted sm" style="text-align:center;line-height:1.45">Você autoriza uma vez no app do banco e a mensalidade é paga sozinha todo mês.</div>
 </div>` : m === 'cartao' ? `<div class="card col" style="gap:10px"><input class="field" placeholder="Número do cartão" inputmode="numeric" value="4111 1111 1111 1111"><div class="grid2"><input class="field" placeholder="Validade" value="12/29"><input class="field" placeholder="CVV" value="123"></div><div class="muted xs">Cartão de teste. Nenhuma cobrança é feita.</div></div>`
    : `<div class="card col" style="gap:8px"><div class="mono xs muted" style="word-break:break-all">23793.38128 60000.000003 00000.000400 1 00000000014990</div><div class="muted xs">Boleto de demonstração. Nenhuma cobrança é feita.</div></div>`}
 <button class="btn" data-a="pay" ${ui.p.paying ? 'disabled' : ''}>${ui.p.paying ? 'Confirmando pagamento…' : 'Confirmar pagamento (simulado)'}</button>
 <div class="muted xs" style="text-align:center">Na versão real a cobrança é feita pelo Asaas. Aqui nada é cobrado.</div>
 </div></div>`;
}

/* ---------- início ---------- */
function videoToday() {
  const t = today();
  return D.videos.find(v => v.publish_date === t) || D.videos.filter(v => v.publish_date && v.publish_date <= t).slice(-1)[0] || D.videos[0] || null;
}
function videoCard(v) {
  if (!v) return '';
  const ready = !!v.video_url;
  return `<div class="vcard" data-a="p-go-video" data-id="${v.id}">
  <div class="vposter"><span class="vplay">${I('play', '')}</span><span class="vdur">${v.duration_s ? Math.floor(v.duration_s / 60) + ':' + pad2(v.duration_s % 60) : ''}</span></div>
  <div style="flex:1;min-width:0"><div class="muted xs">VÍDEO DO DIA · ${esc(v.theme || 'Saúde')}</div><h3 style="margin-top:2px">${esc(v.title)}</h3>
  <div class="muted xs" style="margin-top:4px">${ready ? 'Assista agora · 1 minuto' : 'Em produção · chega em breve'}${v.reviewer ? ' · revisado por ' + esc(v.reviewer) : ''}</div></div></div>`;
}
function sPHome() {
  const P = planBy(planCode()), h = refDoc(), nd = nextDose();
  const qa = (ic, t, s, a, lock) => `<button class="qa" data-a="${a}">${lock ? `<span class="lock muted">${I('lock')}</span>` : ''}<div class="ico">${I(ic)}</div><div>${t}<small>${s}</small></div></button>`;
  const now = Date.now();
  const nextAp = myAppts().filter(a => Date.parse(a.starts_at) > now - 3600000 && ['agendada', 'confirmada'].includes(a.status))[0];
  const nextV = D.visits.find(v => familyNames().includes(v.patient_name) && !['concluida', 'cancelada'].includes(v.status));
  return `<div class="body"><div class="pad" style="padding-top:6px">
 <div class="row sp"><div><div class="muted sm">Olá,</div><h2 style="font-size:26px">${esc(firstName(me().name))}</h2></div><span class="chip">${esc(P ? P.name : '')}</span></div>
 <div class="hero" style="margin-top:16px"><div class="row" style="gap:14px"><div class="av" style="width:58px;height:58px;border:2px solid rgba(255,255,255,.5)">${DOC_AV}</div>
  <div style="flex:1"><div style="font-size:12px;opacity:.8">SEU MÉDICO DE REFERÊNCIA</div><h3 style="font-size:19px;margin-top:2px">${esc(h ? h.name : '')}</h3><div style="font-size:13px;opacity:.85;display:flex;align-items:center;gap:8px;margin-top:3px"><span class="live"></span>${docAvail() ? 'Online agora' : 'Em atendimento'} · ${esc(h ? h.specialty : '')}</div></div></div></div>
 <button class="sos" data-a="sos" style="margin-top:14px"><div class="ring">${I('video')}</div><div style="flex:1"><div style="font-size:18px;font-weight:700;letter-spacing:-.4px">Plantão 24h</div><div style="font-size:13px;opacity:.88;margin-top:2px">Falar com um médico agora · espera média 2 min</div></div>${I('chev')}</button>
 ${nd ? `<div class="card tap row" style="margin-top:12px" data-a="p-tab" data-v="meds"><div class="ico ${nd.state === 'agora' ? 'r' : ''}">${I('pill')}</div><div style="flex:1"><div class="muted xs">${nd.state === 'agora' ? 'HORA DO REMÉDIO' : 'PRÓXIMO REMÉDIO'}</div><h3>${esc(nd.med.name)} ${esc(nd.med.dose || '')} · ${dayLabel(nd.sched) === 'Hoje' ? '' : dayLabel(nd.sched) + ' '}${nd.time}</h3></div>${I('chev')}</div>` : ''}
 <div class="grid2" style="margin-top:12px">
  ${qa('chat', 'Assistente', 'Remédios e dúvidas', 'p-go-chat')}
  ${qa('cal', 'Consultas', 'Seu médico e especialistas', 'p-go-spec')}
  ${qa('house', 'Visita em casa', 'O médico vai até você', 'p-go-visit', planCode() !== 'casa')}
  ${qa('users', 'Família', 'Dependentes no plano', 'p-go-family')}
 </div>
 ${nextAp ? `<div class="card tap row" style="margin-top:12px" data-a="p-tab" data-v="agenda"><div class="ico g">${I('cal')}</div><div style="flex:1"><div class="muted xs">PRÓXIMA CONSULTA</div><h3>${esc(nextAp.specialty || KIND[nextAp.kind].n)} · ${dayLabel(nextAp.starts_at)}, ${hm(nextAp.starts_at)}</h3></div>${I('chev')}</div>` : ''}
 ${nextV ? `<div class="card tap row" style="margin-top:12px" data-a="p-go-visitstatus" data-id="${nextV.id}"><div class="ico a">${I('house')}</div><div style="flex:1"><div class="muted xs">VISITA EM CASA</div><h3>${VIS_ST[nextV.status]} · ${esc(nextV.day_label)}, ${esc(nextV.time_label)}</h3></div>${I('chev')}</div>` : ''}
 <div style="margin-top:14px">${videoCard(videoToday())}</div>
 ${planCode() !== 'casa' ? `<div class="card" style="margin-top:14px;background:var(--mist);border:0"><h3>Quer o médico em casa?</h3><p class="sm muted" style="margin-top:4px;line-height:1.45">No plano Casa você tem visitas domiciliares e 1 especialista por mês.</p><button class="btn sm2" style="margin-top:12px" data-a="upsell">Conhecer o plano Casa</button></div>` : ''}
 </div></div>${pTabs()}`;
}

/* ---------- remédios (assistente) ---------- */
const DOSE_CHIP = { tomei: ['Tomei', 'g'], pulada: ['Pulada', 'r'], adiada: ['Adiada', 'a'], pendente: ['', ''], agora: ['Agora', 'r'], perdida: ['Não registrada', 'a'] };
function doseRow(d) {
  const c = DOSE_CHIP[d.state], soon = d.state === 'pendente' && d.sched - Date.now() < 3600000;
  const acts = ['agora', 'adiada', 'perdida'].includes(d.state) || soon;
  return `<div class="dose ${d.state}"><div class="dt">${d.time}</div><div style="flex:1;min-width:0"><h3>${esc(d.med.name)} <span class="muted" style="font-weight:500">${esc(d.med.dose || '')}</span></h3>
  <div class="muted xs">${esc(d.med.instructions || '')}${d.med.patient_name !== me().name ? ' · ' + esc(d.med.patient_name) : ''}${d.state === 'adiada' ? ' · lembra de novo às ' + hm(d.log.snooze_until) : ''}${d.state === 'perdida' ? ' · não registrada' : ''}</div>
  ${acts ? `<div class="bt3"><button data-a="dose" data-v="tomei" data-m="${d.med.id}" data-t="${d.sched}">Tomei</button><button data-a="dose" data-v="adiada" data-m="${d.med.id}" data-t="${d.sched}">Adiar 15 min</button><button data-a="dose" data-v="pulada" data-m="${d.med.id}" data-t="${d.sched}">Pular</button></div>` : ''}</div>
  ${c[0] && !acts ? `<span class="chip ${c[1]}">${c[0]}</span>` : d.state === 'agora' ? `<span class="chip r">Agora</span>` : ''}</div>`;
}
function sPMeds() {
  const ad = adherence(), ds = dosesOn(today()), meds = myMeds(), hl = D.health.filter(h => familyNames().includes(h.patient_name)).slice(-3).reverse();
  const hk = { pressao: 'Pressão', glicemia: 'Glicemia', peso: 'Peso', sintoma: 'Sintoma' };
  return `<div class="body"><div class="pad" style="padding-top:6px">
 <div class="row sp"><h2>Remédios</h2>${ad != null ? `<span class="chip ${ad >= 80 ? 'g' : 'a'}">Adesão 7 dias: ${ad}%</span>` : ''}</div>
 <button class="card tap row aiask" data-a="p-go-chat" style="margin-top:14px;width:100%;text-align:left"><div class="ico">${I('chat')}</div><div style="flex:1"><h3>Assistente MedUp</h3><div class="muted sm">“Esqueci o remédio, e agora?” · “Anota pressão 12 por 8”</div></div>${I('chev')}</button>
 <h3 style="margin-top:20px">Hoje</h3>
 <div class="col" style="margin-top:10px;gap:10px">${ds.map(doseRow).join('') || '<div class="card muted sm" style="text-align:center">Nenhum horário hoje.</div>'}</div>
 <div class="grid2" style="margin-top:12px"><button class="btn ghost sm2" data-a="alarm-test">${I('bell')}Testar alarme</button><button class="btn ghost sm2" data-a="notif-perm">${I('phone')}Alertas no celular</button></div>
 <h3 style="margin-top:22px">Meus remédios</h3>
 <div class="col" style="margin-top:10px;gap:10px">
 ${meds.map(m => { const sd = stockDays(m); return `<div class="card"><div class="row sp"><div style="min-width:0"><h3>${esc(m.name)} <span class="muted" style="font-weight:500">${esc(m.dose || '')}</span></h3><div class="muted sm">${(m.times || []).join(' · ')}${m.patient_name !== me().name ? ' · ' + esc(m.patient_name) : ''}</div></div><button class="muted" data-a="med-edit" data-id="${m.id}" aria-label="Editar">${I('chev')}</button></div>
  ${sd != null ? `<div class="row sp sm" style="margin-top:10px"><span class="muted">Estoque: ${m.stock} un.</span><b style="color:${sd <= 5 ? 'var(--red)' : 'var(--green)'}">${sd <= 0 ? 'acabou' : 'dura ' + sd + (sd === 1 ? ' dia' : ' dias')}</b></div><div class="rbar" style="margin-top:6px"><i style="width:${Math.min(100, sd / 30 * 100)}%;background:${sd <= 5 ? 'var(--red)' : 'var(--green)'}"></i></div>` : ''}
  ${sd != null && sd <= 5 ? `<button class="btn sm2" style="margin-top:12px;width:100%" data-a="renew" data-id="${m.id}">Renovar receita com ${esc(refDoc().name)}</button>` : ''}</div>`; }).join('') || '<div class="card muted sm" style="text-align:center">Nenhum remédio cadastrado.</div>'}
 </div>
 <div class="grid2" style="margin-top:12px"><button class="btn sm2" data-a="med-new">${I('plus')}Adicionar</button><button class="btn ghost sm2" data-a="med-import">${I('doc')}Da última receita</button></div>
 <h3 style="margin-top:22px">Diário de saúde</h3>
 <div class="col" style="margin-top:10px;gap:8px">${hl.map(h => `<div class="card row sp sm"><span>${hk[h.kind]} <b>${esc(h.value)}</b>${h.patient_name !== me().name ? ' · ' + esc(h.patient_name) : ''}</span><span class="muted">${ago(h.logged_at)}</span></div>`).join('') || '<div class="muted sm">Sem registros.</div>'}</div>
 <button class="btn ghost sm2" style="margin-top:10px;width:100%" data-a="sheet" data-v="health">${I('plus')}Anotar pressão, glicemia ou peso</button>
 <p class="muted xs" style="margin-top:16px;line-height:1.5">O assistente organiza horários e registra doses. Ele não muda dose nem tratamento: isso é sempre com o médico. Em emergência, ligue 192.</p>
 </div></div>${pTabs()}`;
}
function sPMedForm() {
  const f = ui.p.medForm || {}, fam = familyNames();
  return `<div class="body"><div style="padding-top:6px">${pBar(f.id && D.medications.some(m => m.id === f.id) ? 'Editar remédio' : 'Novo remédio')}</div><div class="pad col" style="gap:12px;padding-top:0">
 ${f.note ? `<div class="card sm" style="background:var(--mist);border:0;line-height:1.45">${esc(f.note)}</div>` : ''}
 <label class="lbl">Para quem<select class="field" id="mf-who">${fam.map(n => `<option ${n === (f.patient_name || me().name) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
 <label class="lbl">Nome do remédio<input class="field" id="mf-name" value="${esc(f.name || '')}" placeholder="Ex.: Losartana"></label>
 <div class="grid2"><label class="lbl">Dose<input class="field" id="mf-dose" value="${esc(f.dose || '')}" placeholder="50 mg"></label><label class="lbl">Estoque (un.)<input class="field" id="mf-stock" inputmode="numeric" value="${f.stock == null ? '' : f.stock}" placeholder="30"></label></div>
 <label class="lbl">Horários (separe por vírgula)<input class="field" id="mf-times" value="${esc((f.times || []).join(', '))}" placeholder="08:00, 20:00"></label>
 <div class="opts">${[['1x ao dia', '08:00'], ['2x', '08:00, 20:00'], ['3x', '07:00, 15:00, 23:00'], ['Almoço e jantar', '12:30, 19:30']].map(([t, v]) => `<button class="opt" data-a="mf-times" data-v="${v}">${t}</button>`).join('')}</div>
 <label class="lbl">Como tomar<input class="field" id="mf-instr" value="${esc(f.instructions || '')}" placeholder="1 comprimido com água"></label>
 <button class="btn" data-a="med-save">Salvar lembretes</button>
 ${f.id && D.medications.some(m => m.id === f.id) ? `<button class="btn ghost" data-a="med-del" data-id="${f.id}">Parar lembretes deste remédio</button>` : ''}
 <div class="muted xs" style="text-align:center;line-height:1.45">Confira os dados com a receita. O MedUp só lembra o que você confirmar.</div>
 </div></div>`;
}

/* ---------- plantão ---------- */
const TRI_SYMS = ['Febre', 'Dor de cabeça', 'Dor de garganta', 'Tosse', 'Coriza ou nariz entupido', 'Dor no corpo', 'Náusea ou vômito', 'Diarreia', 'Dor abdominal', 'Alergia ou coceira', 'Outro'];
const triSymptom = t => (t.syms || []).filter(x => x !== 'Outro').concat((t.syms || []).includes('Outro') && t.other && t.other.trim() ? [t.other.trim().slice(0, 120)] : []).join(', ');
function sPTriage() {
  const t = ui.p.tri, m = me(), fam = [{ n: m.name, l: firstName(m.name) + ' (você)' }].concat(deps().map(d => ({ n: d.name, l: d.name + (d.age != null ? ' (' + d.age + (d.age === 1 ? ' ano)' : ' anos)') : '') })));
  const sel = t.syms || [], other = sel.includes('Outro'), ok = !!triSymptom(t);
  return `<div class="body"><div style="padding-top:6px">${pBar('Plantão 24h')}</div><div class="pad col" style="gap:18px;padding-top:0">
 <div class="card" style="background:#FFF1DA;border:0;display:flex;gap:10px;align-items:flex-start;color:#7a4a05">${I('alert')}<div class="sm" style="line-height:1.45">Falta de ar intensa, dor forte no peito, desmaio ou sinais de AVC: ligue <b>192 (SAMU)</b> agora.</div></div>
 <div><h3>Quem vai ser atendido?</h3><div class="opts" style="margin-top:10px">${fam.map(f => `<button class="opt ${((t.who || m.name) === f.n) ? 'on' : ''}" data-a="tri" data-k="who" data-v="${esc(f.n)}">${esc(f.l)}</button>`).join('')}</div></div>
 <div><h3>O que está sentindo?</h3><div class="muted xs" style="margin-top:4px">Pode marcar mais de um.</div>
  <div class="opts" style="margin-top:10px">${TRI_SYMS.map(s2 => `<button class="opt ${sel.includes(s2) ? 'on' : ''}" data-a="tri" data-k="sym" data-v="${s2}" aria-pressed="${sel.includes(s2)}">${sel.includes(s2) ? I('check') : ''}${s2}</button>`).join('')}</div>
  ${other ? `<input class="field" id="tri-other" style="margin-top:10px" maxlength="120" placeholder="Descreva o que está sentindo" value="${esc(t.other || '')}">` : ''}</div>
 <div><h3>Desde quando?</h3><div class="opts" style="margin-top:10px">${['Hoje', '1 a 2 dias', '3 dias ou mais'].map(s2 => `<button class="opt ${t.since === s2 ? 'on' : ''}" data-a="tri" data-k="since" data-v="${s2}">${s2}</button>`).join('')}</div></div>
 <button class="btn" data-a="tri-send" ${ok ? '' : 'disabled'}>${I('video')}Chamar o médico</button>
 </div></div>`;
}
const myQ = () => D.queue.find(x => x.id === ui.p.curQ);
const docLink = q => docInviteLink(q);                                       // link do médico: convite de 24 h para esta chamada, sem a chave
const docLinkMsg = q => firstName(q.patient_name) + ' está no plantão MedUp. Atender: ' + (docLink(q) || '');
function sPCalling() {
  const q = myQ(), h = refDoc();
  const pos = q ? Math.max(1, D.queue.filter(x => x.status === 'aguardando' && qLive(x) && Date.parse(x.created_at) <= Date.parse(q.created_at)).length) : 1;
  return `<div class="body" style="display:flex"><div class="pad col" style="flex:1;align-items:center;justify-content:center;text-align:center;gap:18px">
 <div style="position:relative"><div class="spin"></div><div class="av" style="position:absolute;inset:9px;width:auto;height:auto">${DOC_AV}</div></div>
 <div><h2>${docAvail() ? 'Chamando ' + esc(h.name) + '…' : 'Médicos em atendimento'}</h2>
 <p class="muted" style="margin-top:8px;line-height:1.5">${docAvail() ? 'Aguarde um instante. Você é o <b>' + pos + 'º</b> da fila.' : 'Você entrou na fila. Tempo estimado: poucos minutos.'}</p></div>
 <div class="card sm" style="text-align:left;width:100%"><div class="muted xs">SEU RELATO</div><div style="margin-top:4px"><b>${q ? esc(q.patient_name) : ''}</b> · ${q ? esc(q.symptom) : ''} · ${q ? esc(q.since_label) : ''}</div></div>
 <div class="card sm vtip" style="text-align:left;width:100%"><b>Teste de vídeo de verdade</b><div style="margin-top:4px;line-height:1.45">${ui.p.linkSent
   ? 'Link enviado. Quando o médico abrir e tocar em <b>Atender</b>, o vídeo começa aqui sozinho. A chamada fica esperando por ele.'
   : `Mande este link para o médico: ele abre direto na chamada. Sem link, em <b data-until="${ui.p.autoAt || 0}">40</b> s o atendimento é simulado.`}</div>
  ${q && !docLink(q) ? (INVS[q.id] && INVS[q.id].err ? `<div class="dlink wait">Não consegui gerar o link: ${esc(INVS[q.id].err)} <button class="linkb2" data-a="inv-retry">Tentar de novo</button></div>` : '<div class="dlink wait">Gerando link seguro para o médico…</div>') : ''}
  ${q && docLink(q) ? `<input class="dlink" id="doc-link" data-a="sel-link" readonly value="${esc(docLink(q))}" aria-label="Link do médico">
  <div class="grid2" style="margin-top:10px"><a class="btn sm2 wa" data-a="doc-link-wa" href="https://wa.me/?text=${encodeURIComponent(docLinkMsg(q))}" target="_blank" rel="noopener">${I('chat')}WhatsApp</a><button class="btn ghost sm2" data-a="copy-doc-link">Copiar link</button></div>` : ''}
  <button class="linkb2 simb" data-a="sim-accept">Simular atendimento agora</button></div>
 <button class="btn ghost" data-a="cancel-call">Cancelar chamada</button>
 </div></div>`;
}
function sPCall() {
  const q = myQ(); if (!q) return sPHome();
  const h = refDoc();
  return `<div class="call"><div class="stat"><span class="row" style="gap:8px"><span class="live"></span>Em consulta</span><span class="mono" data-since="${Date.parse(q.started_at || q.created_at)}">00:00</span></div>
 ${videoStage('p', q.doctor_name || h.name, `<div class="bigav">${DOC_AV}</div><div style="color:#b9c7f3;font-size:14px;margin-top:-6px">${esc(h.specialty)} · ${crmTxt(h)}</div><div class="wave">${'<i></i>'.repeat(9)}</div>`)}
 <div class="ctrls"><button data-a="ctl" data-v="mic" class="${ui.p.mic === false ? 'off' : ''}">${I(ui.p.mic === false ? 'mic-off' : 'mic')}</button><button data-a="ctl" data-v="cam" class="${ui.p.cam === false ? 'off' : ''}">${I(ui.p.cam === false ? 'cam-off' : 'video')}</button><button data-a="ctl" data-v="chat">${I('chat')}</button><button class="end" data-a="call-end" aria-label="Encerrar">${I('end')}</button></div></div>`;
}
function sPSummary() {
  const q = myQ(), ds = q ? D.documents.filter(d => d.queue_id === q.id) : [];
  const rec = ds.find(d => d.type === 'Receita' && medsFromDoc(d).length) || ds.find(d => d.type === 'Receita');
  return `<div class="body"><div class="pad col" style="gap:16px;padding-top:24px;align-items:stretch">
 <div style="text-align:center"><div class="ico g" style="width:64px;height:64px;border-radius:22px;margin:0 auto">${I('check', '')}</div><h2 style="margin-top:14px;font-size:26px">Consulta finalizada</h2><p class="muted" style="margin-top:6px">${q && q.started_at && q.ended_at ? 'Duração ' + mmss(Date.parse(q.ended_at) - Date.parse(q.started_at)) + ' · ' : ''}${esc(q ? q.doctor_name || '' : '')}</p></div>
 <div><h3>Documentos emitidos</h3><div class="col" style="margin-top:10px;gap:10px">${ds.map(d => `<div class="card tap row" data-a="viewdoc" data-id="${d.id}"><div class="ico ${d.type === 'Receita' ? '' : 'a'}">${I(d.type === 'Receita' ? 'pill' : 'doc')}</div><div style="flex:1"><h3>${esc(d.title)}</h3><div class="muted sm">Assinado digitalmente (simulado)</div></div>${I('chev')}</div>`).join('') || '<div class="muted sm">Nenhum documento nesta consulta.</div>'}</div></div>
 ${rec ? `<button class="btn green" data-a="med-from-doc" data-id="${rec.id}">${I('bell')}Criar lembretes desta receita</button>` : ''}
 <div class="card" style="text-align:center"><h3>Como foi o atendimento?</h3><div class="row" style="justify-content:center;gap:6px;margin-top:10px">${[1, 2, 3, 4, 5].map(n => `<button data-a="rate" data-v="${n}" aria-label="${n} estrelas" style="color:${n <= (q && q.rating || 0) ? 'var(--amber)' : '#c8ccd8'}"><svg class="i" style="width:34px;height:34px;${n <= (q && q.rating || 0) ? 'fill:currentColor' : ''}"><use href="#ic-star"/></svg></button>`).join('')}</div></div>
 <button class="btn ghost" data-a="sum-done">Voltar ao início</button>
 </div></div>`;
}

/* ---------- agenda e consultas ---------- */
function sPAgenda() {
  const now = Date.now(), ap = myAppts().filter(a => Date.parse(a.starts_at) > now - 12 * 3600000).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const vs = D.visits.filter(v => familyNames().includes(v.patient_name) && v.status !== 'cancelada');
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Agenda</h2>
 <div class="col" style="margin-top:16px;gap:12px">
 ${ap.map(a => { const d = docById(a.doctor_id), st = APPT_ST[a.status], open = ['agendada', 'confirmada'].includes(a.status) && Date.parse(a.starts_at) > now;
    return `<div class="card"><div class="row"><div class="ico g">${I('cal')}</div><div style="flex:1;min-width:0"><h3>${esc(a.specialty || KIND[a.kind].n)}</h3><div class="muted sm">${esc(d ? d.name : '')} · ${dayLabel(a.starts_at)}, ${hm(a.starts_at)}${a.patient_name !== me().name ? ' · ' + esc(a.patient_name) : ''}</div></div><span class="chip ${st[1]}">${st[0]}</span></div>
    ${open ? `<div class="grid2" style="margin-top:12px">${a.status === 'agendada' ? `<button class="btn sm2" data-a="ap-confirm" data-id="${a.id}">Confirmar presença</button>` : `<button class="btn green sm2" data-a="toast" data-v="A sala abre 10 minutos antes da consulta">Entrar na sala</button>`}<button class="btn ghost sm2" data-a="ap-cancel" data-id="${a.id}">Cancelar</button></div>` : ''}</div>`; }).join('')}
 ${vs.map(v => `<div class="card tap row" data-a="p-go-visitstatus" data-id="${v.id}"><div class="ico a">${I('house')}</div><div style="flex:1"><h3>Visita em casa</h3><div class="muted sm">${esc(v.day_label)}, ${esc(v.time_label)} · ${VIS_ST[v.status]}</div></div>${I('chev')}</div>`).join('')}
 ${!ap.length && !vs.length ? `<div class="card muted" style="text-align:center;padding:26px">Nada agendado por enquanto.</div>` : ''}
 </div>
 <div class="col" style="margin-top:16px;gap:10px"><button class="btn" data-a="p-book" data-id="${refDoc().id}">Consulta com ${esc(refDoc().name)}</button><div class="grid2"><button class="btn ghost" data-a="p-go-spec">Especialista</button><button class="btn ghost" data-a="p-go-visit">Visita em casa</button></div></div>
 <p class="muted xs" style="margin-top:14px;line-height:1.5">Você recebe confirmação no app 24 horas e 2 horas antes. Cancelamento pelo app até 2 horas antes.</p>
 </div></div>${pTabs()}`;
}
function sPSpec() {
  const left = specIncludedLeft(), price = lim('specialist_price') || 128;
  const groups = {};
  specialists().forEach(d => { (groups[d.specialty] = groups[d.specialty] || []).push(d); });
  return `<div class="body"><div style="padding-top:6px">${pBar('Consultas')}</div><div class="pad col" style="gap:12px;padding-top:0">
 <div class="card tap row" data-a="p-book" data-id="${refDoc().id}"><div class="av" style="width:46px;height:46px">${DOC_AV}</div><div style="flex:1"><h3>${esc(refDoc().name)}</h3><div class="muted sm">Seu médico de referência · incluso no plano</div></div>${I('chev')}</div>
 <div class="card sm" style="background:var(--mist);border:0">${left ? 'Seu plano Casa inclui <b>' + left + ' especialista</b> neste mês sem custo.' : 'Especialistas com desconto para assinantes: <b>' + money(price) + '</b> por consulta (valor de referência).'}</div>
 ${Object.keys(groups).sort().map(sp => groups[sp].map(d => `<div class="card tap row" data-a="p-book" data-id="${d.id}"><div class="ico">${I('steth')}</div><div style="flex:1"><h3>${esc(sp)}</h3><div class="muted sm">${esc(d.name)}</div></div>${I('chev')}</div>`).join('')).join('')}
 </div></div>`;
}
function sPBook() {
  const b = ui.p.book, d = docById(b.doc); if (!d) return sPHome();
  const kinds = d.role === 'especialista' ? ['especialista'] : ['teleconsulta', 'retorno'];
  const days = daysWithSlots(d, kinds, 6);
  if (!b.day && days[0]) b.day = days[0].day;
  const cur = days.find(x => x.day === b.day), slots = cur ? cur.slots : [];
  const isSpec = d.role === 'especialista', left = specIncludedLeft(), price = isSpec ? (left ? 0 : (lim('specialist_price') || 128)) : 0;
  return `<div class="body"><div style="padding-top:6px">${pBar('Agendar')}</div><div class="pad col" style="gap:18px;padding-top:0">
 <div class="card row"><div class="ico">${I('steth')}</div><div><h3>${esc(d.name)}</h3><div class="muted sm">${esc(d.specialty)} · videochamada · ${crmTxt(d)}</div></div></div>
 <div><h3>Para quem</h3><div class="opts" style="margin-top:10px">${familyNames().map(n => `<button class="opt ${(b.who || me().name) === n ? 'on' : ''}" data-a="bk" data-k="who" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
 <div><h3>Dia</h3>${days.length ? `<div class="opts" style="margin-top:10px">${days.map(x => `<button class="opt ${b.day === x.day ? 'on' : ''}" data-a="bk" data-k="day" data-v="${x.day}">${dayLabel(x.day)}</button>`).join('')}</div>` : '<div class="muted sm" style="margin-top:8px">Sem horários livres nas próximas 3 semanas.</div>'}</div>
 ${slots.length ? `<div><h3>Horário</h3><div class="opts" style="margin-top:10px">${slots.map(s => `<button class="opt ${b.slot === s.t ? 'on' : ''}" data-a="bk" data-k="slot" data-v="${s.t}">${s.t}</button>`).join('')}</div><div class="muted xs" style="margin-top:8px">Horários vêm da agenda que o médico configurou no app dele.</div></div>` : ''}
 <div class="card row sp"><span class="muted">Valor</span><b>${price ? money(price) : 'Incluso no plano'}</b></div>
 <button class="btn" data-a="book" ${b.day && b.slot ? '' : 'disabled'}>Confirmar agendamento</button></div></div>`;
}

/* ---------- visita em casa ---------- */
function visitsThisMonth() { const mes = ym(Date.now()); return D.visits.filter(v => familyNames().includes(v.patient_name) && v.status !== 'cancelada' && ym(v.created_at) === mes).length; }
function sPVisit() {
  if (planCode() !== 'casa') return sPUpsell();
  const ds = ['Hoje'].concat([1, 2, 3, 4].map(i => dayLabel(addDays(new Date(), i)))), v = ui.p.vis, used = visitsThisMonth(), max = lim('visits_per_month');
  return `<div class="body"><div style="padding-top:6px">${pBar('Visita em casa')}</div><div class="pad col" style="gap:18px;padding-top:0">
 <div class="card sm row sp" style="background:var(--mist);border:0"><span>Visitas neste mês</span><b>${used} de ${max}</b></div>
 <div><h3>Endereço</h3><input class="field" id="vaddr" style="margin-top:10px" value="${esc(v.addr)}"><div class="muted xs" style="margin-top:6px">Área atendida no protótipo: São Luís/MA.</div></div>
 <div><h3>Dia</h3><div class="opts" style="margin-top:10px">${ds.map(d => `<button class="opt ${v.day === d ? 'on' : ''}" data-a="vpick" data-k="day" data-v="${d}">${d}</button>`).join('')}</div></div>
 <div><h3>Janela de horário</h3><div class="opts" style="margin-top:10px">${['08:00–10:00', '10:00–12:00', '14:00–16:00', '16:00–18:00'].map(d => `<button class="opt ${v.time === d ? 'on' : ''}" data-a="vpick" data-k="time" data-v="${d}">${d}</button>`).join('')}</div></div>
 <div><h3>Motivo</h3><div class="opts" style="margin-top:10px">${['Consulta de rotina', 'Mobilidade reduzida', 'Criança doente', 'Acompanhamento'].map(d => `<button class="opt ${v.why === d ? 'on' : ''}" data-a="vpick" data-k="why" data-v="${d}">${d}</button>`).join('')}</div></div>
 ${used >= max ? `<div class="card sm" style="background:#FFF1DA;border:0;color:#7a4a05">Você já usou as ${max} visitas do mês. Uma visita extra tem taxa (valor a definir).</div>` : ''}
 <button class="btn" data-a="book-visit" ${v.day && v.time && v.why ? '' : 'disabled'}>Solicitar visita</button></div></div>`;
}
function sPUpsell() {
  return `<div class="body"><div style="padding-top:6px">${pBar('Visita em casa')}</div><div class="pad col" style="gap:16px;padding-top:0;align-items:center;text-align:center">
 <div class="ico a" style="width:72px;height:72px;border-radius:24px">${I('house', '')}</div>
 <h2>Disponível no plano Casa</h2><p class="muted" style="line-height:1.5">O médico vai até você, com prioridade no agendamento e 1 especialista por mês incluso.</p>
 <div style="width:100%">${planCard('casa')}</div>
 <button class="btn" data-a="go-casa">Fazer upgrade para o plano Casa</button></div></div>`;
}
function mapSvg(st) {
  const pts = [[26, 120], [84, 104], [132, 66], [200, 52], [262, 26]], t = { agendada: 0, a_caminho: .6, em_atendimento: 1, concluida: 1, cancelada: 0 }[st];
  const seg = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(seg)), f = seg - i;
  const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
  return `<div class="map"><svg viewBox="0 0 288 150" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="288" height="150" fill="#0f1a3a"/>${[30, 60, 90, 120].map(v => `<path d="M0 ${v}H288" stroke="#1b2a58" stroke-width="1"/>`).join('')}${[48, 96, 144, 192, 240].map(v => `<path d="M${v} 0V150" stroke="#1b2a58" stroke-width="1"/>`).join('')}
 <polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#2f4bb0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
 <polyline points="${pts.slice(0, i + 1).concat([[x, y]]).map(p => p.join(',')).join(' ')}" fill="none" stroke="#7C9BFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="26" cy="120" r="7" fill="#fff"/><circle cx="262" cy="26" r="9" fill="#16B77B"/><circle cx="262" cy="26" r="15" fill="#16B77B" opacity=".25"/>
 <circle cx="${x}" cy="${y}" r="9" fill="#1A4FF0" stroke="#fff" stroke-width="3"/></svg></div>`;
}
function sPVisitStatus() {
  const v = D.visits.find(x => x.id === ui.p.curV); if (!v) return sPHome();
  const order = ['agendada', 'a_caminho', 'em_atendimento', 'concluida'], ix = order.indexOf(v.status);
  const steps = [['Visita confirmada', v.day_label + ', ' + v.time_label], ['Médico a caminho', (v.doctor_name || 'Médico') + ' + enfermagem'], ['Em atendimento', 'Consulta na sua casa'], ['Visita concluída', 'Resumo e receitas no app']];
  return `<div class="body"><div style="padding-top:6px">${pBar('Visita em casa')}</div><div class="pad col" style="gap:16px;padding-top:0">
 ${mapSvg(v.status)}
 <div class="card row"><div class="ico a">${I('pin')}</div><div style="flex:1"><h3>${esc(v.address)}</h3><div class="muted sm">${v.status === 'a_caminho' ? 'Chega em cerca de 12 min' : VIS_ST[v.status]}</div></div></div>
 <div class="card"><div class="stepper">${steps.map((s, k) => `<div class="step ${k <= ix ? 'done' : ''} ${k === ix ? 'now' : ''}"><div class="n">${k <= ix ? I('check', '') : ''}</div><div><h3>${s[0]}</h3><div class="muted sm">${esc(s[1])}</div></div></div>`).join('')}</div></div>
 ${VIS_NEXT[v.status] ? `<button class="btn ghost" data-a="adv-visit" data-id="${v.id}">Simular andamento da visita</button>` : ''}
 </div></div>`;
}

/* ---------- família, documentos, perfil, vídeos ---------- */
function sPFamily() {
  const max = lim('dependents');
  if (!max) return `<div class="body"><div style="padding-top:6px">${pBar('Família')}</div><div class="pad col" style="gap:16px;padding-top:0;align-items:center;text-align:center"><div class="ico" style="width:72px;height:72px;border-radius:24px">${I('users', '')}</div><h2>Dependentes no plano Família</h2><p class="muted" style="line-height:1.5">Inclua até 3 dependentes (filhos, pais, cônjuge). O cuidador recebe alerta quando um remédio não é tomado.</p><button class="btn" data-a="go-fam">Ver plano Família</button></div></div>`;
  const ds = deps(), m = me();
  return `<div class="body"><div style="padding-top:6px">${pBar('Família')}</div><div class="pad col" style="gap:12px;padding-top:0">
 <div class="card row"><div class="av ini">${esc(m.name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</div><div style="flex:1"><h3>${esc(m.name)}</h3><div class="muted sm">Titular · recebe os alertas de remédio da família</div></div><span class="chip">Titular</span></div>
 ${ds.map(d => `<div class="card row"><div class="av ini">${esc(d.name[0])}</div><div style="flex:1"><h3>${esc(d.name)}</h3><div class="muted sm">${d.age != null ? d.age + ' anos · ' : ''}dependente</div></div><button data-a="rm-dep" data-id="${d.id}" class="muted" aria-label="Remover">${I('x')}</button></div>`).join('')}
 ${ds.length < max ? `<button class="btn ghost" data-a="sheet" data-v="dep">${I('user-plus')}Adicionar dependente</button>` : `<div class="muted sm" style="text-align:center">Limite de ${max} dependentes atingido.</div>`}
 </div></div>`;
}
function sPDocs() {
  const docs = D.documents.filter(d => !d.patient_name || familyNames().includes(d.patient_name)).slice().reverse();
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Documentos</h2><p class="muted sm" style="margin-top:4px">Receitas, atestados e exames com assinatura digital.</p>
 <div class="col" style="margin-top:16px;gap:12px">
 ${docs.map(d => `<div class="card tap row" data-a="viewdoc" data-id="${d.id}"><div class="ico ${d.type === 'Receita' ? '' : 'a'}">${I(d.type === 'Receita' ? 'pill' : 'doc')}</div><div style="flex:1"><h3>${esc(d.title)}</h3><div class="muted sm">${esc(d.issued_by || '')} · ${ddmm(d.issued_at)}</div></div>${I('chev')}</div>`).join('') || '<div class="card muted" style="text-align:center;padding:26px">Nenhum documento ainda.</div>'}
 </div></div></div>${pTabs()}`;
}
function sPDoc() {
  const d = D.documents.find(x => x.id === ui.p.curDoc); if (!d) return sPHome();
  return `<div class="body"><div style="padding-top:6px">${pBar(d.type)}</div><div class="pad col" style="padding-top:0;gap:14px">
 <div class="paper"><div class="row sp"><div class="row" style="gap:8px"><svg viewBox="0 0 120 120" style="width:30px;height:30px"><use href="#mark"/></svg><span class="wm" style="font-size:17px">med<b>up</b></span></div><span class="mono xs muted">${ddmm(d.issued_at)}</span></div><hr>
 <div class="xs muted">${esc(d.type.toUpperCase())}</div><div style="font-weight:600;margin-top:2px">Paciente: ${esc(d.patient_name || me().name)}</div>
 ${Array.isArray(d.items) && d.items.length ? rxDocHtml(d) : `<div style="margin-top:12px;white-space:pre-line">${esc(d.body)}</div>`}<hr>
 <div class="row sp"><div><div style="font-weight:600">${esc(d.issued_by)}</div><div class="xs muted">CRM-MA (exemplo)</div><div class="xs muted" style="margin-top:6px">Assinatura digital ICP-Brasil (simulada)</div></div><div class="qr"></div></div></div>
 <div class="muted xs" style="text-align:center">Documento de demonstração, sem valor clínico ou legal.</div>
 ${d.type === 'Receita' ? `<button class="btn green" data-a="med-from-doc" data-id="${d.id}">${I('bell')}Criar lembretes desta receita</button>` : ''}
 <button class="btn ghost" data-a="toast" data-v="Documento compartilhado (simulado)">${I('send')}Compartilhar</button></div></div>`;
}
function sPPerfil() {
  const P = planBy(planCode()), s = mainSub(), acc = myAccount();
  const perm = NATIVE ? NAT.perm : 'Notification' in window ? Notification.permission : 'indisponível';
  return `<div class="body"><div class="pad" style="padding-top:6px"><h2>Perfil</h2>
 <div class="card row" style="margin-top:16px"><div class="av ini" style="width:56px;height:56px;font-size:20px">${esc(me().name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</div><div><h3 style="font-size:18px">${esc(me().name)}</h3><div class="muted sm">${acc ? esc(acc.email || acc.phone || '') : 'marina@exemplo.com'}</div></div></div>
 ${acc ? `<div class="card sm" style="margin-top:12px;line-height:1.6"><div class="muted xs">MEU CADASTRO</div>
  <div>CPF ${esc(acc.cpf_masked || '')} · nascimento ${acc.birth_date ? esc(String(acc.birth_date).split('-').reverse().join('/')) : ''}</div>
  <div>Celular ${esc(acc.phone || '')} ${acc.verified_at ? '<span class="chip g" style="padding:2px 8px">verificado</span>' : ''}</div>
  <div>${esc([acc.street, acc.number].filter(Boolean).join(', '))}${acc.complement ? ' — ' + esc(acc.complement) : ''}</div>
  <div>${esc([acc.district, acc.city].filter(Boolean).join(', '))}${acc.uf ? '/' + esc(acc.uf) : ''} · CEP ${esc(acc.cep || '')}</div>
  <div class="muted xs" style="margin-top:4px">Aceites: termos, privacidade e telemedicina${acc.consents && acc.consents.ia ? ', assistente virtual' : ''}${acc.consents && acc.consents.wpp ? ', WhatsApp' : ''}</div></div>` : ''}
 <div class="hero" style="margin-top:14px"><div style="font-size:12px;opacity:.8">SEU PLANO</div><div style="font-size:26px;font-weight:700;letter-spacing:-.8px;margin-top:4px">${esc(P.name)}</div><div style="opacity:.85;font-size:14px;margin-top:2px">${money(P.price)} /mês · próxima cobrança ${s && s.next_charge_at ? ddmm(s.next_charge_at) : 'em 30 dias'}</div></div>
 <div class="col" style="margin-top:14px;gap:10px">
  <button class="btn ghost" data-a="p-go-plans">Alterar plano</button>
  <button class="btn ghost" data-a="p-go-family">Dependentes</button>
  <button class="btn ghost" data-a="notif-perm">Alertas no celular: ${perm === 'granted' ? 'ativados' : perm === 'denied' ? 'bloqueados no navegador' : 'ativar'}</button>
  <button class="btn ghost" data-a="sheet" data-v="cancel-sub" style="color:var(--red)">Cancelar assinatura</button>
 </div>
 <div class="muted xs" style="margin-top:18px;line-height:1.5">Seus dados de saúde são protegidos conforme a LGPD. O MedUp é um serviço de assinatura de cuidado médico, não é plano de saúde. Em emergência, ligue 192 (SAMU).</div>
 </div></div>${pTabs()}`;
}
function sPVideos() {
  const t = today(), list = D.videos.slice().sort((a, b) => String(a.publish_date).localeCompare(String(b.publish_date)));
  return `<div class="body"><div style="padding-top:6px">${pBar('Vídeos de saúde')}</div><div class="pad col" style="gap:12px;padding-top:0">
 <p class="muted sm" style="line-height:1.45">Um vídeo curto por dia sobre remédios e rotina saudável, revisado por médico.</p>
 ${list.map(v => `<div class="card tap row" data-a="p-go-video" data-id="${v.id}"><div class="vthumb">${I('play', '')}</div><div style="flex:1;min-width:0"><h3>${esc(v.title)}</h3><div class="muted sm">${esc(v.theme || '')} · ${v.publish_date === t ? 'Hoje' : v.publish_date ? dayLabel(v.publish_date) : ''}</div></div><span class="chip ${v.video_url ? 'g' : ''}">${v.video_url ? 'Assistir' : 'Em breve'}</span></div>`).join('')}
 </div></div>`;
}
function sPVideo() {
  const v = D.videos.find(x => x.id === ui.p.curVid); if (!v) return sPVideos();
  return `<div class="body"><div style="padding-top:6px">${pBar('Vídeo do dia')}</div><div class="pad col" style="gap:14px;padding-top:0">
 ${v.video_url ? `<video src="${esc(v.video_url)}" controls playsinline style="width:100%;border-radius:18px;background:#000;aspect-ratio:9/16"></video>` : `<div class="vposter big"><span class="vplay">${I('play', '')}</span><div class="vsoon">Vídeo em produção<br><small>A estrutura já está pronta. O vídeo entra aqui quando for publicado.</small></div></div>`}
 <div><div class="muted xs">${esc((v.theme || '').toUpperCase())}</div><h2 style="margin-top:4px">${esc(v.title)}</h2>
 <div class="muted sm" style="margin-top:6px">${v.reviewer ? 'Revisado por ' + esc(v.reviewer) + ' · ' : ''}conteúdo educativo, não substitui consulta.</div></div>
 <button class="btn ghost" data-a="p-go-videos">Ver todos os vídeos</button></div></div>`;
}

/* ---------- folhas (sheets) e alarme ---------- */
function pSheet() {
  const s = ui.p.sheet; if (!s) return '';
  if (s.startsWith('terms-')) return termsSheet(s.slice(6));
  if (s === 'dep') return `<div class="sheet-bg" data-a="sheet-bg"><div class="sheet"><div class="grab"></div><h2>Novo dependente</h2>
 <div class="col" style="margin-top:14px"><input class="field" id="depn" placeholder="Nome"><input class="field" id="depa" placeholder="Idade" inputmode="numeric"><button class="btn" data-a="save-dep">Adicionar</button></div></div></div>`;
  if (s === 'health') return `<div class="sheet-bg" data-a="sheet-bg"><div class="sheet"><div class="grab"></div><h2>Diário de saúde</h2>
 <div class="col" style="margin-top:14px"><select class="field" id="hk"><option value="pressao">Pressão (ex.: 12/8)</option><option value="glicemia">Glicemia (mg/dL)</option><option value="peso">Peso (kg)</option></select><input class="field" id="hv" placeholder="Valor"><button class="btn" data-a="save-health">Anotar</button></div></div></div>`;
  if (s === 'cancel-sub') return `<div class="sheet-bg" data-a="sheet-bg"><div class="sheet"><div class="grab"></div><h2>Cancelar assinatura?</h2>
 <p class="muted" style="margin-top:10px;line-height:1.5">Sem multa. O acesso continua até o fim do mês pago. Na demonstração, você volta para a tela de planos.</p>
 <div class="col" style="margin-top:14px"><button class="btn red" data-a="cancel-sub">Cancelar assinatura</button><button class="btn ghost" data-a="sheet-close">Manter meu plano</button></div></div></div>`;
  if (s === 'alarm') {
    const a = ui.p.alarm, m = a && D.medications.find(x => x.id === a.m); if (!m) { ui.p.sheet = null; return ''; }
    return `<div class="sheet-bg alarm" data-a="sheet-bg"><div class="sheet"><div class="grab"></div>
 <div class="row" style="gap:14px"><div class="ico r" style="width:58px;height:58px;border-radius:20px">${I('bell', '')}</div><div><div class="muted xs">HORA DO REMÉDIO · ${hm(a.t)}</div><h2 style="margin-top:2px">${esc(m.name)} ${esc(m.dose || '')}</h2></div></div>
 <p style="margin-top:12px;line-height:1.5">${esc(m.instructions || 'Tome conforme a receita.')}${m.patient_name !== me().name ? '<br><b>Para: ' + esc(m.patient_name) + '</b>' : ''}</p>
 <div class="col" style="margin-top:16px"><button class="btn green" data-a="dose" data-v="tomei" data-m="${m.id}" data-t="${a.t}">Tomei</button><div class="grid2"><button class="btn ghost" data-a="dose" data-v="adiada" data-m="${m.id}" data-t="${a.t}">Adiar 15 min</button><button class="btn ghost" data-a="dose" data-v="pulada" data-m="${m.id}" data-t="${a.t}">Pular</button></div></div></div></div>`;
  }
  return '';
}

function viewP() {
  const p = ui.p; let inner;
  if (!planCode() && !['welcome', 'signup', 'verify', 'consent', 'plans', 'pay'].includes(p.s)) p.s = 'welcome';
  if (planCode() && p.s === 'welcome') p.s = 'home';
  if (p.s === 'calling') { const q = myQ(); if (q && q.status === 'em_consulta') p.s = 'call'; else if (q && q.status === 'finalizada') p.s = 'summary'; else if (!q || q.status === 'cancelada') p.s = 'home'; }
  if (p.s === 'call') { const q = myQ(); if (q && q.status === 'finalizada') p.s = 'summary'; }
  if (p.restoreQ) {
    const q = D.queue.find(x => x.id === p.restoreQ), viva = qLive(q);
    if (viva && planCode()) { p.curQ = q.id; p.s = q.status === 'aguardando' ? 'calling' : 'call'; p.prev = ['home']; p.restoreQ = null; }
    else if (q || NET.synced > ui.bootAt) { p.restoreQ = null; if (!viva) ss.set('medup-pcall', null); }
  }
  if (p.s === 'calling') { const q = myQ(); if (q && p.autoQ !== q.id) { p.autoQ = q.id; p.autoAt = Date.now() + (docAvail() ? 40000 : 60000); p.linkSent = false; } }
  switch (p.s) {
    case 'welcome': inner = sPWelcome(); break;
    case 'signup': inner = sPSignup(); break;
    case 'verify': inner = sPVerify(); break;
    case 'consent': inner = sPConsent(); break;
    case 'plans': inner = sPPlans(); break;
    case 'pay': inner = sPPay(); break;
    case 'home': inner = p.tab === 'agenda' ? sPAgenda() : p.tab === 'docs' ? sPDocs() : p.tab === 'perfil' ? sPPerfil() : p.tab === 'meds' ? sPMeds() : sPHome(); break;
    case 'triage': inner = sPTriage(); break;
    case 'calling': inner = sPCalling(); break;
    case 'call': inner = sPCall(); break;
    case 'summary': inner = sPSummary(); break;
    case 'spec': inner = sPSpec(); break;
    case 'book': inner = sPBook(); break;
    case 'visit': inner = sPVisit(); break;
    case 'upsell': inner = sPUpsell(); break;
    case 'visitstatus': inner = sPVisitStatus(); break;
    case 'family': inner = sPFamily(); break;
    case 'doc': inner = sPDoc(); break;
    case 'chat': inner = sPChat(); break;
    case 'medform': inner = sPMedForm(); break;
    case 'videos': inner = sPVideos(); break;
    case 'video': inner = sPVideo(); break;
    default: inner = sPHome();
  }
  clearTimeout(timers.accept);
  if (p.s === 'calling' && !p.linkSent) { const q = myQ(); if (q && q.status === 'aguardando') timers.accept = setTimeout(() => acceptQ(q.id, 'auto'), Math.max(0, p.autoAt - Date.now())); }
  return phone(inner, toastHtml('p') + pSheet());
}
