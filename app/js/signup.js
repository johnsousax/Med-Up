/* MedUp — cadastro do paciente (protótipo: SMS simulado, CPF validado e guardado só mascarado) */
'use strict';

const onlyDigits = v => String(v || '').replace(/\D/g, '');
const maskCpf = v => { const d = onlyDigits(v).slice(0, 11); return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); };
const maskPhone = v => { const d = onlyDigits(v).slice(0, 11); if (d.length <= 2) return d.length ? '(' + d : ''; if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2); if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6); return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7); };
const maskCep = v => { const d = onlyDigits(v).slice(0, 8); return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d; };
function cpfOk(v) {
  const c = onlyDigits(v); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  let s = 0; for (let i = 0; i < 9; i++) s += +c[i] * (10 - i);
  if ((s * 10) % 11 % 10 !== +c[9]) return false;
  s = 0; for (let i = 0; i < 10; i++) s += +c[i] * (11 - i);
  return (s * 10) % 11 % 10 === +c[10];
}
const ageFrom = b => { const d = parseYmd(b), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
const myAccount = () => { const m = me(); return (D.accounts || []).filter(a => a.patient_id === m.id).slice(-1)[0] || null; };
const suNew = () => ({ name: '', cpf: '', birth: '', phone: '', email: '', cep: '', street: '', num: '', comp: '', district: '', city: '', uf: '', code: '', codeIn: '', cons: {}, err: {}, cepMsg: '' });

function suValidate(s) {
  const e = {};
  if (s.name.trim().split(/\s+/).length < 2) e.name = 'Escreva nome e sobrenome.';
  if (!cpfOk(s.cpf)) e.cpf = 'CPF inválido. Confira os números.';
  if (!s.birth) e.birth = 'Informe a data de nascimento.';
  else { const a = ageFrom(s.birth); if (isNaN(a) || a > 120) e.birth = 'Data inválida.'; else if (a < 18) e.birth = 'O titular precisa ter 18 anos ou mais. Menores entram como dependentes.'; }
  if (onlyDigits(s.phone).length !== 11) e.phone = 'Celular com DDD, ex.: (98) 98888-7777.';
  if (s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.email)) e.email = 'E-mail inválido.';
  if (onlyDigits(s.cep).length !== 8) e.cep = 'CEP com 8 números.';
  if (!s.street.trim()) e.street = 'Informe a rua.';
  if (!s.num.trim()) e.num = 'Número (ou "s/n").';
  if (!s.city.trim() || !/^[A-Za-z]{2}$/.test(s.uf.trim())) e.city = 'Cidade e UF.';
  return e;
}
async function lookupCep(cep) {
  const su = ui.p.su; if (!su) return;
  su.cepMsg = 'Buscando endereço…'; paintCepMsg();
  try {
    const r = await fetch('https://viacep.com.br/ws/' + onlyDigits(cep) + '/json/'); const j = await r.json();
    if (j.erro) throw new Error('não encontrado');
    Object.assign(su, { street: j.logradouro || su.street, district: j.bairro || su.district, city: j.localidade || su.city, uf: j.uf || su.uf });
    ['street', 'district', 'city', 'uf'].forEach(k => { const el = document.getElementById('su-' + k); if (el) el.value = su[k]; });
    su.cepMsg = 'Endereço preenchido pelo CEP.';
  } catch (e) { su.cepMsg = 'CEP não encontrado. Preencha o endereço.'; }
  paintCepMsg();
}
function paintCepMsg() { const el = document.getElementById('su-cepmsg'); if (el && ui.p.su) el.textContent = ui.p.su.cepMsg || ''; }

function suField(id, label, opts = {}) {
  const s = ui.p.su, er = s.err[opts.errKey || id];
  return `<label class="lbl">${label}<input class="field ${er ? 'bad' : ''}" id="su-${id}" value="${esc(s[id] || '')}" ${opts.type ? 'type="' + opts.type + '"' : ''} ${opts.im ? 'inputmode="' + opts.im + '"' : ''} ${opts.ac ? 'autocomplete="' + opts.ac + '"' : ''} ${opts.ph ? 'placeholder="' + esc(opts.ph) + '"' : ''} ${opts.max ? 'maxlength="' + opts.max + '"' : ''}>${er ? `<span class="ferr">${esc(er)}</span>` : ''}</label>`;
}
const suSteps = n => `<div class="steps3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}<span>Passo ${n} de 3</span></div>`;

function sPSignup() {
  const s = ui.p.su || (ui.p.su = suNew());
  return `<div class="body"><div style="padding-top:6px">${pBar('Criar conta')}</div><div class="pad col" style="gap:14px;padding-top:0">
 ${suSteps(1)}
 <div class="card sm" style="background:var(--mist);border:0;line-height:1.45">Protótipo: use <b>dados fictícios</b>. O CPF é conferido e guardado só com os últimos dígitos.</div>
 ${suField('name', 'Nome completo', { ac: 'name', ph: 'Ex.: Ana Paula Souza', max: 80 })}
 <div class="grid2">${suField('cpf', 'CPF', { im: 'numeric', ph: '000.000.000-00', max: 14 })}${suField('birth', 'Nascimento', { type: 'date' })}</div>
 ${suField('phone', 'Celular com DDD', { im: 'tel', ac: 'tel', ph: '(98) 98888-7777', max: 15 })}
 ${suField('email', 'E-mail (opcional)', { im: 'email', ac: 'email', ph: 'voce@email.com', max: 120 })}
 <div class="grid2">${suField('cep', 'CEP', { im: 'numeric', ph: '65000-000', max: 9 })}<div class="lbl">&nbsp;<span class="muted xs" id="su-cepmsg" style="font-weight:500;padding-top:12px">${esc(s.cepMsg || 'O endereço é preenchido pelo CEP.')}</span></div></div>
 ${suField('street', 'Rua', { ac: 'address-line1', max: 120 })}
 <div class="grid2">${suField('num', 'Número', { max: 10 })}${suField('comp', 'Complemento', { max: 60 })}</div>
 ${suField('district', 'Bairro', { max: 60 })}
 <div class="grid2">${suField('city', 'Cidade', { max: 60 })}${suField('uf', 'UF', { max: 2, errKey: 'city' })}</div>
 <button class="btn" data-a="su-next">Continuar</button>
 <div class="muted xs" style="text-align:center">Já tem conta? Na versão real, o login é pelo código no celular.</div>
 </div></div>`;
}
function sPVerify() {
  const s = ui.p.su; if (!s) return sPSignup();
  const ph = onlyDigits(s.phone);
  return `<div class="body"><div style="padding-top:6px">${pBar('Confirmar celular')}</div><div class="pad col" style="gap:16px;padding-top:0">
 ${suSteps(2)}
 <div><h2>Digite o código</h2><p class="muted" style="margin-top:6px;line-height:1.5">Enviamos um código de 6 números por SMS para <b>(${ph.slice(0, 2)}) •••••-${ph.slice(-4)}</b>.</p></div>
 <input class="field code6 ${s.err.code ? 'bad' : ''}" id="su-codeIn" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" value="${esc(s.codeIn || '')}">
 ${s.err.code ? `<span class="ferr">${esc(s.err.code)}</span>` : ''}
 <div class="card sm" style="background:#FFF1DA;border:0;color:#7a4a05;line-height:1.45">Protótipo: o SMS é simulado. Seu código é <b class="mono">${esc(s.code)}</b>.</div>
 <button class="btn" data-a="su-verify">Confirmar</button>
 <button class="btn ghost" data-a="su-resend">Reenviar código</button>
 </div></div>`;
}
const CONS = [
  ['termos', 'Li e aceito os Termos de uso e o contrato de assinatura', true],
  ['priv', 'Li e aceito a Política de privacidade (LGPD) e o uso dos meus dados de saúde para o atendimento', true],
  ['tele', 'Autorizo o atendimento por telemedicina (vídeo, chat e documentos digitais)', true],
  ['ia', 'Quero usar o assistente virtual para organizar meus remédios (opcional)', false],
  ['wpp', 'Quero receber lembretes e avisos por WhatsApp (opcional)', false]
];
const TERMS = {
  termos: ['Termos de uso (resumo)', 'O MedUp é um serviço de assinatura de cuidado médico prestado pela própria empresa e pelos médicos dela. Não é plano de saúde: não cobre exames, internação nem rede de terceiros. Sem fidelidade; cancelamento pelo app; 7 dias de arrependimento. Em emergência, ligue 192.'],
  priv: ['Privacidade (resumo)', 'Seus dados de saúde são sensíveis pela LGPD. Usamos só para o seu atendimento, guardamos o prontuário pelo prazo legal e você pode pedir cópia ou correção a qualquer momento. Não vendemos dados.'],
  tele: ['Telemedicina (resumo)', 'O atendimento a distância segue as regras do Conselho Federal de Medicina. O médico pode indicar consulta presencial ou pronto-socorro quando necessário.'],
  ia: ['Assistente virtual (resumo)', 'O assistente organiza horários, lembra remédios e tira dúvidas simples. Ele avisa que é virtual, não dá diagnóstico, não muda dose e encaminha ao médico quando preciso.'],
  wpp: ['WhatsApp (resumo)', 'Mensagens de lembrete e confirmação pelo WhatsApp oficial do MedUp. Você pode desligar quando quiser.']
};
function sPConsent() {
  const s = ui.p.su; if (!s) return sPSignup();
  const ok = CONS.filter(c => c[2]).every(c => s.cons[c[0]]);
  return `<div class="body"><div style="padding-top:6px">${pBar('Autorizações')}</div><div class="pad col" style="gap:12px;padding-top:0">
 ${suSteps(3)}
 <p class="muted sm" style="line-height:1.45">Os três primeiros são obrigatórios para usar o MedUp.</p>
 ${CONS.map(([k, t, req]) => `<div class="cons"><input type="checkbox" id="su-c-${k}" ${s.cons[k] ? 'checked' : ''}><label for="su-c-${k}">${esc(t)}${req ? ' <b style="color:var(--red)">*</b>' : ''}</label><button class="muted xs" data-a="sheet" data-v="terms-${k}">Ler</button></div>`).join('')}
 <button class="btn" data-a="su-finish" ${ok ? '' : 'disabled'}>Criar minha conta</button>
 </div></div>`;
}
function termsSheet(k) {
  const t = TERMS[k]; if (!t) return '';
  return `<div class="sheet-bg" data-a="sheet-bg"><div class="sheet"><div class="grab"></div><h2>${esc(t[0])}</h2><p style="margin-top:10px;line-height:1.55">${esc(t[1])}</p><p class="muted xs" style="margin-top:10px">Texto de demonstração. A versão final é escrita com o advogado.</p><button class="btn" style="margin-top:14px;width:100%" data-a="sheet-close">Entendi</button></div></div>`;
}

function signupAct(a, d) {
  const p = ui.p, s = p.su;
  const read = () => { ['name', 'cpf', 'birth', 'phone', 'email', 'cep', 'street', 'num', 'comp', 'district', 'city', 'uf', 'codeIn'].forEach(k => { const el = document.getElementById('su-' + k); if (el) s[k] = el.value; }); };
  switch (a) {
    case 'su-next': {
      read(); s.err = suValidate(s); s.name = s.name.trim().replace(/\s+/g, ' '); s.uf = s.uf.trim().toUpperCase();
      if (Object.keys(s.err).length) { localToast('p', 'Confira os campos em vermelho.'); render(); const b = document.querySelector('.field.bad'); if (b) b.scrollIntoView({ block: 'center' }); return true; }
      s.code = String(Math.floor(100000 + Math.random() * 900000)); s.codeIn = ''; pGo('verify'); render(); return true;
    }
    case 'su-resend': s.code = String(Math.floor(100000 + Math.random() * 900000)); s.err.code = null; localToast('p', 'Novo código enviado (simulado).'); render(); return true;
    case 'su-verify': read(); if (onlyDigits(s.codeIn) !== s.code) { s.err.code = 'Código incorreto. Confira e tente de novo.'; render(); return true; } s.err.code = null; s.verifiedAt = new Date().toISOString(); pGo('consent'); render(); return true;
    case 'su-finish': {
      if (!CONS.filter(c => c[2]).every(c => s.cons[c[0]])) return true;
      const m = me(), oldDeps = deps(), pid = m.id || newId(), now = new Date().toISOString(), cpf = onlyDigits(s.cpf);
      put('medup_patients', { id: pid, name: s.name, age: ageFrom(s.birth), relation: 'titular' });
      oldDeps.forEach(x => remove('medup_patients', x.id));
      const cons = { versao: '2026-12', aceito_em: now }; CONS.forEach(([k]) => { cons[k] = !!s.cons[k]; });
      put('medup_accounts', { id: newId(), patient_id: pid, cpf_masked: '***.***.' + cpf.slice(6, 9) + '-' + cpf.slice(9), birth_date: s.birth, phone: s.phone, email: s.email.trim() || null, cep: maskCep(s.cep), street: s.street.trim(), number: s.num.trim(), complement: s.comp.trim() || null, district: s.district.trim(), city: s.city.trim(), uf: s.uf, consents: cons, verified_at: s.verifiedAt || now });
      p.vis.addr = s.street.trim() + ', ' + s.num.trim() + (s.district ? ' — ' + s.district.trim() : '');
      log('Novo cadastro — ' + firstName(s.name) + ' (' + s.city.trim() + '/' + s.uf + ')');
      p.su = null; p.prev = []; p.sel = 'familia'; p.s = 'plans'; localToast('p', 'Conta criada! Agora escolha seu plano.'); render(); return true;
    }
  }
  return false;
}
