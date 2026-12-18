/* MedUp — painel de gestão (visão geral, escala do plantão, médicos, conteúdo do vídeo do dia) */
'use strict';

const BASE = { essencial: 206, familia: 124, casa: 82 };   // base ilustrativa da operação
function totals() {
  const c = Object.assign({}, BASE);
  D.subscriptions.filter(s => s.status === 'ativa').forEach(s => { c[s.plan_code] = (c[s.plan_code] || 0) + 1; });
  const mrr = plans().reduce((t, p) => t + (c[p.code] || 0) * Number(p.price), 0);
  return { c, n: Object.values(c).reduce((a, b) => a + b, 0), mrr };
}
function aTabs() {
  return `<div class="atabs">${[['visao', 'Visão geral'], ['escala', 'Escala do plantão'], ['medicos', 'Médicos'], ['conteudo', 'Vídeo do dia']].map(([k, t]) => `<button class="${ui.a.tab === k ? 'on' : ''}" data-a="a-tab" data-v="${k}">${t}</button>`).join('')}</div>`;
}
function aVisao() {
  const T = totals(), fin = D.queue.filter(q => q.status === 'finalizada').length, wait = D.queue.filter(q => q.status === 'aguardando' && qLive(q)).length;
  const online = D.doctors.filter(d => d.online && d.status === 'ativo').length, now = Date.now();
  const holes = D.shifts.filter(s => Date.parse(s.ends_at) > now && (s.status === 'descoberto' || s.status === 'troca_pedida')).length;
  const seedSubs = [['Carla Mendes', 'Família', '12/12'], ['Roberto Lima', 'Essencial', '11/12'], ['Fernanda Alves', 'Casa', '11/12'], ['Paulo Henrique', 'Essencial', '10/12']];
  const subs = D.subscriptions.slice().reverse().map(s => [s.holder_name, (planBy(s.plan_code) || {}).name, ddmm(s.started_at), s.status]).concat(seedSubs.map(x => x.concat('ativa'))).slice(0, 7);
  const months = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], vals = [38, 52, 64, 78, 91, 101, Math.round(T.mrr / 1000)], mx = Math.max(...vals);
  const chart = `<svg viewBox="0 0 420 170" width="100%">${vals.map((v, i) => { const h = v / mx * 120, x = 14 + i * 58; return `<rect x="${x}" y="${140 - h}" width="40" height="${h}" rx="10" fill="${i === vals.length - 1 ? '#1A4FF0' : '#C9D8FF'}"/><text x="${x + 20}" y="160" text-anchor="middle" font-size="12" fill="#6B7080">${months[i]}</text><text x="${x + 20}" y="${134 - h}" text-anchor="middle" font-size="12" font-weight="600" fill="#1A1B1F">${v}k</text>`; }).join('')}</svg>`;
  const pl = plans().map((p, i) => [p.name, T.c[p.code] || 0, ['#B9C9FF', '#7C9BFF', '#1A4FF0'][i % 3]]);
  return `<div class="kpis">
  <div class="kpi"><div class="l">Assinantes ativos</div><div class="v">${T.n}</div><div class="d">+${D.subscriptions.length + 23} no mês</div></div>
  <div class="kpi"><div class="l">Receita recorrente (MRR)</div><div class="v">${money0(T.mrr)}</div><div class="d">+8,1% vs. mês anterior</div></div>
  <div class="kpi"><div class="l">Plantão agora</div><div class="v">${wait} na fila</div><div class="d">${online} médicos online · espera média 2 min 40 s</div></div>
  <div class="kpi ${holes ? 'warn' : ''}"><div class="l">Escala dos próximos 7 dias</div><div class="v">${holes ? holes + ' turno' + (holes > 1 ? 's' : '') + ' aberto' + (holes > 1 ? 's' : '') : 'Completa'}</div><div class="d">${holes ? '<button class="linkb" data-a="a-tab" data-v="escala">Resolver na escala</button>' : 'Todos os turnos com médico'}</div></div>
 </div>
 <div class="cols">
  <div class="card"><div class="row sp"><h3>Receita recorrente por mês (R$ mil)</h3><span class="chip">Ilustrativo até nov</span></div>${chart}</div>
  <div class="card"><h3>Assinantes por plano</h3><div class="col" style="margin-top:14px;gap:16px">${pl.map(p => `<div><div class="row sp sm"><b>${esc(p[0])}</b><span class="muted">${p[1]} · ${Math.round(p[1] / T.n * 100)}%</span></div><div class="rbar" style="margin-top:6px"><i style="width:${p[1] / T.n * 100}%;background:${p[2]}"></i></div></div>`).join('')}</div></div>
 </div>
 <div class="cols">
  <div class="card"><div class="row sp"><h3>Últimos assinantes</h3><button class="btn ghost sm2" data-a="a-addsub">${I('plus')}Simular novo assinante</button></div>
  <div class="scrollx"><table style="margin-top:6px"><tr><th>Nome</th><th>Plano</th><th>Desde</th><th>Status</th></tr>${subs.map(s => `<tr><td>${esc(s[0])}</td><td>${esc(s[1] || '')}</td><td>${s[2]}</td><td><span class="chip ${s[3] === 'ativa' ? 'g' : 'r'}">${s[3] === 'ativa' ? 'Ativo' : 'Cancelado'}</span></td></tr>`).join('')}</table></div></div>
  <div class="card"><h3>Atividade em tempo real</h3><div class="feed" style="margin-top:12px">${D.activity.slice(0, 9).map(a => `<div class="it"><span class="live" style="margin-top:5px"></span><div style="flex:1">${esc(a.txt)}<div class="muted xs">${hm(a.created_at)}</div></div></div>`).join('')}</div></div>
 </div>
 <div class="muted xs" style="text-align:center">Consultas no mês: ${(1286 + fin).toLocaleString('pt-BR')} · NPS 78 · churn 2,1% (ilustrativos)</div>`;
}
function aEscala() {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => ymd(addDays(new Date(), i))), pls = plantonistas();
  const cell = s => {
    if (!s) return '<td><span class="muted xs">—</span></td>';
    const d = docById(s.doctor_id), bad = s.status !== 'escalado';
    return `<td class="${bad ? 'hole' : ''}"><div class="sm"><b>${d ? esc(d.name) : 'Sem médico'}</b></div><div class="xs ${bad ? '' : 'muted'}">${s.status === 'troca_pedida' ? 'Troca pedida' : s.status === 'descoberto' ? 'Turno aberto' : 'Escalado'}</div>
    ${bad ? `<select class="field mini" aria-label="Escalar médico no turno" data-a2="a-assign" data-id="${s.id}"><option value="">Escalar médico…</option>${pls.filter(p => p.id !== s.doctor_id).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>` : ''}</td>`;
  };
  return `<div class="card"><div class="row sp"><h3>Escala do plantão 24h · próximos 7 dias</h3><span class="chip">2 turnos de 12 h por dia</span></div>
 <div class="scrollx"><table class="esc" style="margin-top:10px"><tr><th>Dia</th><th>Dia · 07h–19h</th><th>Noite · 19h–07h</th></tr>
 ${days.map(dd => { const sh = D.shifts.filter(s => ymd(s.starts_at) === dd); return `<tr><td><b>${dayLabel(dd)}</b><div class="muted xs">${DOWL[wday(parseYmd(dd))]}</div></td>${cell(sh.find(s => hm(s.starts_at) === '07:00'))}${cell(sh.find(s => hm(s.starts_at) === '19:00'))}</tr>`; }).join('')}</table></div>
 <p class="muted xs" style="margin-top:10px">Turnos abertos e trocas pedidas pelos médicos aparecem em vermelho. Ao escalar, o médico vê o turno no app dele.</p></div>
 <div class="card"><h3>Plantonistas</h3><div class="scrollx"><table style="margin-top:6px"><tr><th>Médico</th><th>Turnos na semana</th><th>Status agora</th></tr>${pls.map(p => `<tr><td>${esc(p.name)}</td><td>${D.shifts.filter(s => s.doctor_id === p.id && days.includes(ymd(s.starts_at))).length}</td><td><span class="chip ${p.online ? 'g' : ''}">${p.online ? 'Online' : 'Offline'}</span></td></tr>`).join('')}</table></div></div>`;
}
function aAcessos() {
  if (isMember()) return '';
  const ms = D.members || [];
  return `<div class="card"><div class="row sp" style="flex-wrap:wrap;gap:10px"><div><h3>Acessos com login</h3><div class="muted xs" style="margin-top:2px">Médicos e gestores entram com e-mail e senha. A chave deste ambiente não sai deste aparelho.</div></div>
  <div class="row" style="gap:8px"><button class="btn ghost sm2" data-a="a-invite" data-v="medico">Convidar médico</button><button class="btn ghost sm2" data-a="a-invite" data-v="gestao">Convidar gestão</button></div></div>
  ${ms.length ? `<div class="scrollx"><table style="margin-top:8px"><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th></th></tr>
  ${ms.map(m => `<tr><td><b>${esc(m.name)}</b></td><td class="xs">${esc(m.email)}</td><td>${m.role === 'gestao' ? 'Gestão' : 'Médico'}</td><td><button class="linkb2 r" data-a="a-member-rm" data-id="${m.id}" aria-label="Remover acesso de ${esc(m.name)}">Remover acesso</button></td></tr>`).join('')}</table></div>`
  : '<p class="muted sm" style="margin-top:10px">Ninguém entrou por convite ainda. O link que o paciente manda ao médico já é um convite.</p>'}</div>`;
}
function aMedicos() {
  const role = { referencia: 'Referência', plantao: 'Plantão', especialista: 'Especialista', visitas: 'Visitas' };
  return aAcessos() + `<div class="card"><div class="row sp"><h3>Equipe médica</h3><button class="btn sm2" data-a="a-sheet" data-v="doc">${I('user-plus')}Cadastrar médico</button></div>
 <div class="scrollx"><table style="margin-top:8px"><tr><th>Médico</th><th>Área</th><th>CRM / RQE</th><th>Função</th><th>Status</th></tr>
 ${D.doctors.map(d => `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.specialty)}</td><td class="mono xs">${esc((d.uf || '') + ' ' + (d.crm || ''))}${d.rqe ? ' · ' + esc(d.rqe) : ''}</td><td>${role[d.role] || ''}</td>
 <td>${d.status === 'em_validacao' ? `<button class="btn sm2" data-a="a-validate" data-id="${d.id}">Validar CRM</button>` : `<span class="chip ${d.status === 'ativo' ? (d.online ? 'g' : '') : 'r'}">${d.status === 'ativo' ? (d.online ? 'Online' : 'Ativo') : 'Inativo'}</span>`}</td></tr>`).join('')}</table></div>
 <p class="muted xs" style="margin-top:10px;line-height:1.5">Na versão real a validação confere CRM, UF e RQE no cadastro público do CFM e pede certificado digital ICP-Brasil e contrato assinado. Aqui é simulada.</p></div>`;
}
function aConteudo() {
  const t = today(), list = D.videos.slice().sort((a, b) => String(a.publish_date).localeCompare(String(b.publish_date)));
  return `<div class="card"><div class="row sp"><h3>Fila do vídeo do dia</h3><button class="btn sm2" data-a="a-sheet" data-v="video">${I('plus')}Novo tema</button></div>
 <p class="muted sm" style="margin-top:6px;line-height:1.45">Um vídeo curto por dia na tela inicial do paciente. Fluxo: roteiro → revisão médica → aprovado → publicado (com o link do vídeo).</p>
 <div class="scrollx"><table style="margin-top:8px"><tr><th>Data</th><th>Tema</th><th>Assunto</th><th>Status</th><th>Revisor</th></tr>
 ${list.map(v => `<tr class="${v.publish_date === t ? 'today' : ''}"><td>${v.publish_date ? dayLabel(v.publish_date) : '—'}</td><td>${esc(v.title)}</td><td class="muted">${esc(v.theme || '')}</td>
 <td><select class="field mini" aria-label="Status do vídeo" data-a2="a-vstatus" data-id="${v.id}">${Object.entries(VID_ST).map(([k, s]) => `<option value="${k}" ${v.status === k ? 'selected' : ''}>${s[0]}</option>`).join('')}</select></td><td class="muted xs">${esc(v.reviewer || '—')}</td></tr>`).join('')}</table></div>
 <p class="muted xs" style="margin-top:10px">Para publicar, o vídeo precisa de um link (Mux, Cloudflare Stream ou outro). Sem link, o paciente vê "Em produção".</p></div>`;
}
function aSheet() {
  const s = ui.a.sheet; if (!s) return '';
  const wrap = (h, inner) => `<div class="sheet-bg center" data-a="sheet-bg"><div class="sheet"><h2>${h}</h2><div class="col" style="margin-top:14px">${inner}</div></div></div>`;
  if (s === 'doc') return wrap('Cadastrar médico', `<input class="field" id="nd-n" placeholder="Nome completo (ex.: Dra. Ana Lima)"><div class="grid2"><input class="field" id="nd-crm" placeholder="CRM" inputmode="numeric"><input class="field" id="nd-uf" placeholder="UF" value="MA" maxlength="2"></div><input class="field" id="nd-sp" placeholder="Especialidade" value="Clínica geral"><input class="field" id="nd-rqe" placeholder="RQE (se especialista)"><select class="field" id="nd-r"><option value="plantao">Plantão 24h</option><option value="especialista">Especialista</option><option value="visitas">Visitas em casa</option></select><button class="btn" data-a="a-docsave">Enviar para validação</button><button class="btn ghost" data-a="sheet-close">Cancelar</button>`);
  if (s === 'video') return wrap('Novo tema do vídeo do dia', `<input class="field" id="nv-t" placeholder="Título (ex.: Como usar a bombinha de asma)"><select class="field" id="nv-th"><option>Uso de remédios</option><option>Rotina saudável</option><option>Doenças crônicas</option><option>Crianças e idosos</option></select><input class="field" id="nv-d" type="date" value="${ymd(addDays(new Date(), D.videos.length))}"><input class="field" id="nv-u" placeholder="Link do vídeo (opcional, para publicar)"><button class="btn" data-a="a-vsave">Adicionar à fila</button><button class="btn ghost" data-a="sheet-close">Cancelar</button>`);
  return '';
}
function viewA() {
  const tab = ui.a.tab || 'visao';
  const body = tab === 'escala' ? aEscala() : tab === 'medicos' ? aMedicos() : tab === 'conteudo' ? aConteudo() : aVisao();
  return `<div class="admin"><header><div class="row"><svg viewBox="0 0 120 120" style="width:34px;height:34px"><use href="#mark"/></svg><div><h3 style="font-size:18px"><span class="wm">med<b>up</b></span> · Gestão</h3><div class="muted xs">Operação, escala, médicos e conteúdo</div></div></div><span class="chip g"><span class="live"></span>Ao vivo</span></header>
 ${aTabs()}<main>${body}<div class="muted xs" style="text-align:center">Painel de demonstração. Números com base ilustrativa somados aos dados deste ambiente. Desenvolvido por NexusUp Company — NexusUp.company</div></main>${aSheet()}</div>`;
}
