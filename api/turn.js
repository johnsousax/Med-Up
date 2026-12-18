// MedUp — GET /api/turn
// Devolve a lista de servidores do vídeo (STUN + TURN da Metered) com credencial temporária.
// Rotação recomendada pela Metered: credencial de 48 h, reemitida a cada 24 h (a nova leva até 2 min
// para valer, então a anterior continua em uso nesse meio-tempo). A chave secreta fica só aqui,
// nas variáveis de ambiente da Vercel (METERED_DOMAIN, METERED_SECRET_KEY), nunca no navegador.
'use strict';

const PREFIX = 'medup-rot-';          // rótulo + momento da criação (a API não devolve a data)
const VIDA = 48 * 3600;               // segundos
const TROCA = 24 * 3600;              // reemite quando a mais nova passa disso
const PROPAGA = 150;                  // segundos até a credencial nova valer

const ORIGENS = [/^https:\/\/medup-eight\.vercel\.app$/, /^https:\/\/medup-[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/, /^https:\/\/localhost$/];   // o último é o app Android (Capacitor)

function origemOk(req) {
  const o = req.headers.origin || '';
  const r = req.headers.referer || '';
  let ref = '';
  try { ref = r ? new URL(r).origin : ''; } catch (e) { ref = ''; }
  const alvo = o || ref;
  return ORIGENS.some(rx => rx.test(alvo));
}

async function json(url, opt) {
  const r = await fetch(url, opt);
  const t = await r.text();
  let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
  if (!r.ok) { const er = new Error((d && d.message) || ('HTTP ' + r.status)); er.status = r.status; throw er; }
  return d;
}

// escolhe a credencial em uso; cria a próxima quando precisa
async function credencial(dom, key, agora) {
  const lista = await json(`https://${dom}/api/v2/turn/credentials?secretKey=${encodeURIComponent(key)}`);
  const minhas = ((lista && lista.data) || [])
    .filter(c => c && !c.expired && typeof c.label === 'string' && c.label.indexOf(PREFIX) === 0)
    .map(c => Object.assign({ ts: Number(c.label.slice(PREFIX.length)) || 0 }, c))
    .filter(c => c.ts > 0 && agora - c.ts < VIDA - 600)
    .sort((a, b) => b.ts - a.ts);
  let nova = null;
  if (!minhas.length || agora - minhas[0].ts > TROCA) {
    nova = await json(`https://${dom}/api/v1/turn/credential?secretKey=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiryInSeconds: VIDA, label: PREFIX + agora })
    });
  }
  const valendo = minhas.find(c => agora - c.ts >= PROPAGA);
  return valendo || minhas[0] || nova;   // na primeira vez só existe a nova (vale em até 2 min)
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const o = req.headers.origin || '';
  if (o && ORIGENS.some(rx => rx.test(o))) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'GET') { res.statusCode = 405; return res.end('[]'); }
  if (!origemOk(req)) { res.statusCode = 403; return res.end(JSON.stringify({ message: 'origem não permitida' })); }
  const dom = process.env.METERED_DOMAIN, key = process.env.METERED_SECRET_KEY;
  if (!dom || !key) { res.statusCode = 500; return res.end(JSON.stringify({ message: 'servidor de vídeo não configurado' })); }
  try {
    const cred = await credencial(dom, key, Math.floor(Date.now() / 1000));
    if (!cred || !cred.apiKey) throw new Error('sem credencial');
    const ice = await json(`https://${dom}/api/v1/turn/credentials?apiKey=${encodeURIComponent(cred.apiKey)}`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.statusCode = 200;
    return res.end(JSON.stringify(Array.isArray(ice) ? ice : []));
  } catch (e) {
    console.error('MedUp /api/turn:', e.message);
    res.statusCode = 502;
    return res.end(JSON.stringify({ message: 'não foi possível obter o servidor de vídeo' }));
  }
};

module.exports._interno = { credencial, origemOk, PREFIX, VIDA, TROCA, PROPAGA };
