/* MedUp — login de quem é convidado (médico ou gestão).
   O link do médico traz um convite (c=) de 24 h. Na primeira vez a pessoa cria o acesso (nome, e-mail e senha);
   depois entra com e-mail e senha. O servidor guarda a senha com bcrypt e devolve uma sessão de 30 dias.
   A chave do ambiente fica só no aparelho do dono e não aparece no link. */
'use strict';

function viewLogin() {
  const L = ui.login || (ui.login = {});
  if (INVITE && !L.info && !L.loadingInfo) {
    L.loadingInfo = true;
    rpc('medup_invite_info', { p_token: INVITE })
      .then(r => { L.info = r; if (!L.mode) L.mode = r.valid && !r.used ? 'novo' : 'entrar'; })
      .catch(e => { L.info = { valid: false, reason: String(e.message || e) }; L.mode = 'entrar'; })
      .then(() => { L.loadingInfo = false; render(); });
  }
  const inf = L.info, pode = !!(inf && inf.valid && !inf.used), novo = L.mode === 'novo' && pode;
  const papel = inf && inf.role === 'gestao' ? 'gestão' : 'médico';
  const head = inf && inf.valid
    ? (inf.patient ? `<b>${esc(inf.patient)}</b> está esperando no plantão. Entre para atender.` : `Você foi convidado como ${papel} do MedUp.`)
    : inf ? `${esc(cap(inf.reason || 'convite inválido'))}. Peça um link novo a quem te convidou, ou entre se já tem acesso.`
    : INVITE ? 'Conferindo o convite…' : 'Entre com o e-mail e a senha do seu acesso.';
  const f = (id, lab, type, ac, ph) => `<label class="lbl">${lab}<input class="field" id="li-${id}" type="${type}" autocomplete="${ac}"${ph ? ` placeholder="${ph}"` : ''} value="${esc(L[id] || '')}"></label>`;
  return phone(`<div class="body" style="display:flex"><div class="pad col lgbox">
   <svg viewBox="0 0 120 120" style="width:56px;height:56px"><use href="#mark"/></svg>
   <div><h2>${novo ? 'Criar seu acesso' : 'Entrar no MedUp'}</h2>
   <p class="muted" style="line-height:1.5;margin-top:6px">${head}</p></div>
   ${L.msg ? `<div class="lgerr" role="alert">${esc(L.msg)}</div>` : ''}
   ${novo ? f('name', 'Seu nome, como o paciente vai ver', 'text', 'name', 'Ex.: Dra. Helena Duarte') : ''}
   ${f('email', 'E-mail', 'email', 'email', 'voce@email.com')}
   ${f('pass', novo ? 'Crie uma senha (8 ou mais caracteres)' : 'Senha', 'password', novo ? 'new-password' : 'current-password', '')}
   <button class="btn" data-a="li-go" ${L.busy ? 'disabled' : ''}>${L.busy ? 'Aguarde…' : novo ? 'Criar acesso e entrar' : 'Entrar'}</button>
   ${pode ? `<button class="linkb2" data-a="li-mode" style="align-self:center">${novo ? 'Já tenho acesso: entrar com senha' : 'Primeiro acesso: criar com este convite'}</button>` : ''}
   <p class="muted xs" style="line-height:1.5">Acesso individual. O convite vale 24 horas e só dá acesso de ${papel}: o médico vê a fila, a agenda e os prontuários, mas não os dados de cadastro, os pagamentos nem a conversa do paciente com o assistente. Dados fictícios de demonstração.</p>
   <button class="linkb2" data-a="li-own" style="align-self:center">Abrir minha própria demonstração</button>
  </div></div>`, toastHtml(ui.role));
}
const cap = s => String(s || '').replace(/^./, c => c.toUpperCase());
function loginRead() { const L = ui.login; ['name', 'email', 'pass'].forEach(k => { const el = document.getElementById('li-' + k); if (el) L[k] = el.value; }); }
function loginAct(a) {
  const L = ui.login || (ui.login = {});
  if (a === 'li-mode') { loginRead(); L.mode = L.mode === 'novo' ? 'entrar' : 'novo'; L.msg = ''; render(); return true; }
  if (a === 'li-own') {
    try { sessionStorage.setItem('medup-modo', 'dono'); localStorage.setItem('medup-modo', 'dono'); sessionStorage.removeItem('medup-inv'); } catch (e) {}
    location.href = location.pathname; return true;
  }
  if (a !== 'li-go') return false;
  loginRead();
  const novo = L.mode === 'novo' && L.info && L.info.valid && !L.info.used;
  const email = (L.email || '').trim(), pass = L.pass || '';
  const erro = t => { L.msg = t; render(); return true; };
  if (novo && (L.name || '').trim().length < 2) return erro('Escreva seu nome.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return erro('Confira o e-mail.');
  if (novo && pass.length < 8) return erro('A senha precisa de pelo menos 8 caracteres.');
  if (!pass) return erro('Digite a senha.');
  L.busy = true; L.msg = ''; render();
  let last = null; try { last = JSON.parse(localStorage.getItem('medup-lastws') || 'null'); } catch (e) {}
  (novo ? rpc('medup_register', { p_token: INVITE, p_name: L.name.trim(), p_email: email, p_pass: pass })
        : rpc('medup_login', { p_email: email, p_pass: pass, p_ws: last, p_token: INVITE || null }))
    .then(r => { if (!r || r.error || !r.session) throw new Error((r && r.error) || 'Não foi possível entrar.'); loginDone(r); })
    .catch(e => { L.busy = false; L.pass = ''; L.msg = cap(String(e.message || e)) + '.'; L.msg = L.msg.replace(/\.\.$/, '.'); render(); });
  return true;
}
function loginDone(r) {
  setAuth(r);
  try { localStorage.setItem('medup-lastws', JSON.stringify(r.ws)); sessionStorage.removeItem('medup-inv'); } catch (e) {}
  ui.login = { msg: '' };
  ui.role = r.role === 'gestao' ? 'a' : 'd';
  if (r.queue_id) { ss.set('medup-dcall', r.queue_id); ui.d.pendingQ = r.queue_id; }
  const u = new URL(location.href); u.searchParams.delete('c'); history.replaceState(null, '', u);
  render(); pull(true);
}
/* primeira sincronização do médico convidado: cria o perfil dele na equipe e usa como "eu" */
function memberProfile() {
  if (!isMember() || !D || !D.me || D.me.role !== 'medico') return;
  let doc = D.doctors.find(x => x.name === D.me.name);
  if (!doc) { doc = { id: newId(), name: D.me.name, specialty: 'Clínica geral', role: 'plantao', status: 'ativo', online: true, crm: null }; put('medup_doctors', doc); }
  if (ui.d.docId !== doc.id) { ui.d.docId = doc.id; try { localStorage.setItem('medup-doc', doc.id); } catch (e) {} }
}
function logout() {
  const s = AUTH && AUTH.session;
  if (s) rpc('medup_logout', { p_session: s }).catch(() => {});
  ss.set('medup-dcall', null);
  sessionEnded('Você saiu. Para entrar de novo, use seu e-mail e senha.');
}

function inviteWithSession() {
  if (!isMember() || !AUTH || !INVITE) return;
  rpc('medup_invite_info', { p_token: INVITE }).then(r => {
    try { sessionStorage.removeItem('medup-inv'); } catch (e) {}
    if (!r || !r.valid) { localToast(ui.role, 'Esse convite não vale mais. Peça um link novo.'); render(); return; }
    if (r.ws !== AUTH.ws) { sessionEnded('Este convite é de outro ambiente. Entre com o acesso dele.'); return; }
    if (r.queue_id) { ss.set('medup-dcall', r.queue_id); ui.d.pendingQ = r.queue_id; ui.role = 'd'; render(); }
  }).catch(() => {});
}
