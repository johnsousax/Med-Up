# Teste do modo APK (Capacitor simulado): python3 tests/nativo.py  (app servido em http://localhost:8790)
import sys, os, json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import mock_banco as mock
from playwright.sync_api import sync_playwright
FAKE = """
window.__ln = { calls: [], listeners: {}, pending: [] };
const rec = (n) => (o) => { window.__ln.calls.push([n, JSON.parse(JSON.stringify(o || {}))]); return Promise.resolve(R[n] ? R[n](o) : {}); };
const R = {
  checkPermissions: () => ({ display: 'prompt' }), requestPermissions: () => ({ display: 'granted' }),
  checkExactNotificationSetting: () => ({ exact_alarm: 'granted' }),
  getPending: () => ({ notifications: window.__ln.pending.map(n => ({ id: n.id })) }),
  schedule: (o) => { window.__ln.pending.push(...o.notifications); return { notifications: o.notifications.map(n => ({ id: n.id })) }; },
  cancel: (o) => { const ids = new Set(o.notifications.map(n => n.id)); window.__ln.pending = window.__ln.pending.filter(n => !ids.has(n.id)); return {}; }
};
const LN = {}; ['createChannel','registerActionTypes','checkPermissions','requestPermissions','checkExactNotificationSetting','changeExactNotificationSetting','getPending','schedule','cancel'].forEach(n => LN[n] = rec(n));
LN.addListener = (ev, cb) => { window.__ln.listeners[ev] = cb; return { remove() {} }; };
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { LocalNotifications: LN } };
"""
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium') if os.path.exists('/opt/pw-browsers/chromium') else p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo')
    ctx.add_init_script(FAKE)
    ctx.route('https://nukdhyvnotaxibfiflel.supabase.co/rest/v1/rpc/*',mock.handle)
    ctx.route('https://medup-eight.vercel.app/**',lambda r: r.fulfill(status=200,body="const MEDUP_CONFIG={version:'0.7.0'}" if 'config.js' in r.request.url else '[]'))
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append('PAGE '+str(e)))
    pg.on('console',lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8790/?w=11111111-2222-4333-8444-555555555555'); pg.wait_for_timeout(1200)
    assert pg.evaluate('NATIVE') and pg.evaluate("SITE")=='https://medup-eight.vercel.app'
    assert not pg.evaluate("navigator.serviceWorker && navigator.serviceWorker.controller"), 'SW no APK'
    pg.click('[data-a="p-go"][data-s="plans"]'); pg.wait_for_timeout(200)
    pg.click('[data-a="pickplan"][data-v="casa"]'); pg.click('[data-a="plan-next"]'); pg.wait_for_timeout(200)
    pg.click('[data-a="pay"]'); pg.wait_for_timeout(1500)
    names=[c[0] for c in pg.evaluate('__ln.calls')]
    assert 'createChannel' in names and 'registerActionTypes' in names, names
    ch=[c[1] for c in pg.evaluate('__ln.calls') if c[0]=='createChannel'][0]
    assert ch['sound']=='medup_toque.ogg' and ch['importance']==5, ch
    # sem permissão ainda: não agenda nada; ao pedir, agenda as doses dos próximos 7 dias
    assert not pg.evaluate('__ln.pending.length'), 'agendou sem permissão'
    pg.evaluate("document.querySelectorAll('.sheet-bg.alarm [data-v=\"tomei\"]').forEach(b=>b.click())")
    pg.click('[data-a="p-tab"][data-v="meds"]'); pg.wait_for_timeout(200)
    pg.click('[data-a="notif-perm"] >> nth=0'); pg.wait_for_timeout(2200)
    pend=pg.evaluate('__ln.pending')
    assert len(pend)>=7, len(pend)
    import time; now=time.time()*1000
    for n in pend:
        assert n['channelId']=='medup-remedios-v1' and n['actionTypeId']=='dose' and n['schedule']['allowWhileIdle'] is True
        assert n['title'].startswith('Hora do remédio · '), n['title']
    assert len(set(n['id'] for n in pend))==len(pend), 'ids repetidos'
    print('alarmes agendados:', len(pend), '| exemplo:', pend[0]['title'], '-', pend[0]['body'])
    # novo remédio pelo formulário -> remarca e inclui
    n0=len(pend)
    pg.evaluate("openMedForm({name:'Vitamina D', dose:'2000 UI', times:['09:00']}); render()"); pg.wait_for_timeout(200)
    pg.fill('#mf-stock','30'); pg.click('[data-a="med-save"]'); pg.wait_for_timeout(2500)
    pend=pg.evaluate('__ln.pending'); assert len(pend)>n0 and any('Vitamina D' in n['title'] for n in pend), (n0,len(pend))
    # Testar alarme: agenda um para daqui a 10 s
    pg.click('[data-a="alarm-test"]'); pg.wait_for_timeout(500)
    t=[n for n in pg.evaluate('__ln.pending') if n['id']==999001]; assert t, 'teste não agendado'
    assert 'em 10 segundos' in pg.inner_text('#stage')
    # botão "Tomei" na notificação registra a dose e tira o alarme dela
    alvo=[n for n in pend if 'Vitamina D' in n['title']][0]
    pg.evaluate("x=>__ln.listeners.localNotificationActionPerformed({actionId:'tomei',notification:{extra:x}})", alvo['extra']); pg.wait_for_timeout(2500)
    logs=pg.evaluate("D.doses.filter(l=>l.medication_id===%s && l.status==='tomei').length" % json.dumps(alvo['extra']['m']))
    assert logs>=1, 'Tomei não registrou'
    assert not any(n['id']==alvo['id'] for n in pg.evaluate('__ln.pending')), 'alarme da dose tomada continuou'
    # "Lembrar em 15 min": adia e cria lembrete
    import time as _t
    outro=[n for n in pg.evaluate('__ln.pending') if n['id']!=999001 and n['title'].startswith('Hora')][0]
    pg.evaluate("x=>{const l=D.doses; }", None)
    # a dose de agora (já passou do horário) adiada pela notificação
    agora=pg.evaluate("(()=>{const d=dosesOn(today()).find(x=>x.state==='agora'||x.state==='pendente'); return d && {m:d.med.id,t:d.sched}})()")
    pg.evaluate("x=>__ln.listeners.localNotificationActionPerformed({actionId:'adiar',notification:{extra:x}})", agora); pg.wait_for_timeout(2500)
    assert any(n['title'].startswith('Lembrete · ') for n in pg.evaluate('__ln.pending')), 'sem lembrete adiado'
    # toque na notificação abre a tela do alarme
    pg.evaluate("x=>__ln.listeners.localNotificationActionPerformed({actionId:'tap',notification:{extra:x}})", outro['extra']); pg.wait_for_timeout(400)
    assert pg.locator('.sheet-bg.alarm').count()==1, 'toque não abriu o alarme'
    pg.screenshot(path='/tmp/nat_alarm.png')
    # link do médico no APK aponta para o site, não para localhost
    assert pg.evaluate("shareLink()").startswith('https://medup-eight.vercel.app/')
    b.close()
errs=[e for e in errs if 'ERR_FAILED' not in e]
print('ERRS',errs); assert not errs
print('OK nativo')
