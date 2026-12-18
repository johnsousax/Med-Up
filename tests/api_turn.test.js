// Teste da rota /api/turn com a Metered simulada (node tests/api_turn.test.js)
'use strict';
const assert = require('assert');
const handler = require('../api/turn.js');
const { PREFIX } = handler._interno;

process.env.METERED_DOMAIN = 'teste.metered.live';
process.env.METERED_SECRET_KEY = 'segredo';
const agora = Math.floor(Date.now() / 1000);

function metered(creds) {
  const log = [];
  global.fetch = async (url, opt = {}) => {
    log.push((opt.method || 'GET') + ' ' + url.replace(/secretKey=[^&]+/, 'secretKey=***'));
    const ok = b => ({ ok: true, status: 200, text: async () => JSON.stringify(b) });
    if (url.includes('/api/v2/turn/credentials')) return ok({ data: creds });
    if (url.includes('/api/v1/turn/credential?') && opt.method === 'POST') {
      const b = JSON.parse(opt.body); const c = { username: 'novo', password: 'x', apiKey: 'key-nova', expiryInSeconds: b.expiryInSeconds, label: b.label };
      creds.push(c); return ok(c);
    }
    if (url.includes('/api/v1/turn/credentials?apiKey=')) {
      const k = decodeURIComponent(url.split('apiKey=')[1]);
      return ok([{ urls: 'turn:global.relay.metered.ca:80', username: 'u-' + k, credential: 'p' }]);
    }
    return { ok: false, status: 404, text: async () => '{}' };
  };
  return log;
}
async function chama(headers = { origin: 'https://medup-eight.vercel.app' }) {
  const res = { h: {}, statusCode: 0, body: '', setHeader(k, v) { this.h[k] = v; }, end(b) { this.body = b; return this; } };
  await handler({ method: 'GET', headers }, res);
  return res;
}

(async () => {
  // 1) primeira vez: cria a credencial de 48 h e devolve os servidores dela
  let creds = [], log = metered(creds);
  let r = await chama();
  assert.strictEqual(r.statusCode, 200, r.body);
  assert.ok(log.some(l => l.startsWith('POST')), 'não criou credencial');
  assert.strictEqual(creds[0].expiryInSeconds, 48 * 3600);
  assert.ok(JSON.parse(r.body)[0].username === 'u-key-nova');
  assert.ok(!r.body.includes('segredo'), 'vazou a chave secreta');

  // 2) credencial de 3 h atrás: usa ela, não cria outra
  creds = [{ apiKey: 'key-3h', label: PREFIX + (agora - 3 * 3600), expired: false }]; log = metered(creds);
  r = await chama();
  assert.ok(!log.some(l => l.startsWith('POST')), 'criou sem precisar');
  assert.strictEqual(JSON.parse(r.body)[0].username, 'u-key-3h');

  // 3) mais nova com 25 h: cria a próxima, mas continua entregando a atual (a nova ainda propaga)
  creds = [{ apiKey: 'key-25h', label: PREFIX + (agora - 25 * 3600), expired: false }]; log = metered(creds);
  r = await chama();
  assert.ok(log.some(l => l.startsWith('POST')), 'não reemitiu depois de 24 h');
  assert.strictEqual(JSON.parse(r.body)[0].username, 'u-key-25h');

  // 4) nova de 1 min + anterior de 25 h: entrega a anterior até a nova valer
  creds = [{ apiKey: 'key-25h', label: PREFIX + (agora - 25 * 3600), expired: false }, { apiKey: 'key-1min', label: PREFIX + (agora - 60), expired: false }]; log = metered(creds);
  r = await chama();
  assert.strictEqual(JSON.parse(r.body)[0].username, 'u-key-25h');
  assert.ok(!log.some(l => l.startsWith('POST')));

  // 5) credenciais de outros rótulos e expiradas são ignoradas
  creds = [{ apiKey: 'outra', label: 'qualquer', expired: false }, { apiKey: 'velha', label: PREFIX + (agora - 3600), expired: true }]; log = metered(creds);
  r = await chama();
  assert.ok(log.some(l => l.startsWith('POST')));
  assert.strictEqual(JSON.parse(r.body)[0].username, 'u-key-nova');

  // 6) origem de outro site é recusada; referer do app é aceito
  metered([]);
  assert.strictEqual((await chama({ origin: 'https://site-estranho.com' })).statusCode, 403);
  assert.strictEqual((await chama({})).statusCode, 403);
  assert.strictEqual((await chama({ referer: 'https://medup-eight.vercel.app/?w=x' })).statusCode, 200);
  // app Android (Capacitor, https://localhost): aceito e com CORS; outro site não recebe o cabeçalho
  metered([]); r = await chama({ origin: 'https://localhost' });
  assert.strictEqual(r.statusCode, 200); assert.strictEqual(r.h['Access-Control-Allow-Origin'], 'https://localhost');
  metered([]); r = await chama({ origin: 'https://site-estranho.com' });
  assert.ok(!r.h['Access-Control-Allow-Origin'], 'CORS liberado para site estranho');
  metered([]); r = await chama({ origin: 'https://localhost.evil.com' }); assert.strictEqual(r.statusCode, 403);

  // 7) sem variáveis de ambiente: erro claro
  delete process.env.METERED_SECRET_KEY;
  assert.strictEqual((await chama()).statusCode, 500);
  console.log('OK /api/turn');
})().catch(e => { console.error(e); process.exit(1); });
