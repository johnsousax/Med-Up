# Regressão da auditoria de 18/12/2026: chamada abandonada fora da fila, aviso de gravação recusada,
# título de documento escapado, rótulos acessíveis e app que se atualiza sozinho.
# Uso: python3 tests/auditoria.py LARGURA ALTURA TAG   (app servido em http://localhost:8790)
import sys, os, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mock_banco as mock
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1400, 900)
tag = sys.argv[3] if len(sys.argv) > 3 else 'd'
WS = '44444444-5555-4666-8777-888888888888'
errs = []
def iso(min_atras):
    return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=min_atras)).isoformat()
with sync_playwright() as p:
    exe = '/opt/pw-browsers/chromium' if os.path.exists('/opt/pw-browsers/chromium') else None
    b = p.chromium.launch(executable_path=exe)
    c = b.new_context(viewport={'width': W, 'height': H}, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort())
    c.route('https://xrejrjdlsvlnjrravlxd.supabase.co/rest/v1/rpc/*', mock.handle)
    c.route('**/api/turn*', mock.api_turn)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e)))
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'status of 400' not in m.text else None)   # 400 = recusa simulada no item 2
    pg.goto(f'http://localhost:8790/?w={WS}'); pg.wait_for_timeout(1500)
    if not pg.evaluate("planCode()"):
        pg.evaluate("put('medup_subscriptions', { id: newId(), holder_name: me().name, plan_code: 'essencial', status: 'ativa', is_main: true })"); pg.wait_for_timeout(600)

    # 1) chamada abandonada (esperando há 40 min) e consulta esquecida (aberta há 4 h) somem da fila
    velha, esquecida, nova = [pg.evaluate('newId()') for _ in range(3)]
    pg.evaluate(f"""put('medup_queue', {{ id: '{velha}', patient_name: 'Paciente Fantasma', symptom: 'Febre', since_label: 'Hoje', status: 'aguardando', created_at: '{iso(40)}' }})""")
    pg.evaluate(f"""put('medup_queue', {{ id: '{esquecida}', patient_name: 'Consulta Esquecida', symptom: 'Tosse', since_label: 'Hoje', status: 'em_consulta', created_at: '{iso(250)}', started_at: '{iso(240)}' }})""")
    pg.evaluate(f"""put('medup_queue', {{ id: '{nova}', patient_name: 'Carlos Lima', symptom: 'Dor de garganta', since_label: 'Hoje', status: 'aguardando' }})""")
    pg.wait_for_timeout(800)
    pg.evaluate("ui.role='d'; ui.d.s='home'; ui.d.tab='home'; render()"); pg.wait_for_timeout(300)
    st = pg.inner_text('#stage')
    assert 'Carlos Lima' in st and 'Paciente Fantasma' not in st and 'Consulta Esquecida' not in st, st[:500]
    assert pg.evaluate("D.queue.filter(q => q.status === 'aguardando' && qLive(q)).length") == 1
    # posição na fila do paciente não conta a chamada abandonada
    pg.evaluate(f"ui.role='p'; ui.p.curQ='{nova}'; ui.p.s='calling'; ui.p.linkSent=true; render()"); pg.wait_for_timeout(300)
    assert '1º' in pg.inner_text('#stage'), pg.inner_text('#stage')[:300]
    pg.evaluate("ui.p.curQ=null; ui.p.s='home'; render()")
    # link do médico para a chamada abandonada: avisa que terminou, sem tela de chamada recebida
    pg.goto(f'http://localhost:8790/?w={WS}&v=medico&q={velha}'); pg.wait_for_timeout(1800)
    assert pg.locator('.call.inc').count() == 0, 'abriu chamada abandonada'
    assert 'já terminou' in pg.inner_text('body'), pg.inner_text('body')[:300]
    print('chamada abandonada fora da fila: ok')

    # 2) gravação recusada pelo banco aparece na tela e a mudança é desfeita
    pg.goto(f'http://localhost:8790/?w={WS}'); pg.wait_for_timeout(1500)
    def recusa(route):
        a = json.loads(route.request.post_data or '{}')
        if route.request.url.endswith('/medup_save') and a.get('p_table') == 'medup_health_logs':
            return route.fulfill(status=400, content_type='application/json', body=json.dumps({'message': 'conteúdo grande demais'}))
        return mock.handle(route)
    pg.route('https://xrejrjdlsvlnjrravlxd.supabase.co/rest/v1/rpc/*', recusa)
    antes = pg.evaluate("D.health.length")
    pg.evaluate("ui.role='p'; render(); put('medup_health_logs', { id: newId(), kind: 'pressao', value: '12/8' })")
    pg.wait_for_timeout(2500)
    assert 'Não foi possível salvar' in pg.inner_text('body'), pg.inner_text('body')[:300]
    assert pg.evaluate("D.health.length") == antes, 'mudança recusada ficou na tela'
    pg.unroute('https://xrejrjdlsvlnjrravlxd.supabase.co/rest/v1/rpc/*')
    print('gravação recusada avisada: ok')

    # 3) título de documento vindo do banco não vira HTML
    did = pg.evaluate("newId()")
    pg.evaluate(f"""put('medup_documents', {{ id: '{did}', type: '<b id=xss>Laudo</b>', title: 'Teste', body: 'x', patient_name: me().name }})""")
    pg.wait_for_timeout(600)
    pg.evaluate(f"ui.role='p'; ui.p.doc='{did}'; ui.p.s='doc'; render()"); pg.wait_for_timeout(300)
    assert pg.locator('#xss').count() == 0, 'título virou HTML'
    print('título escapado: ok')

    # 4) selects da gestão com rótulo acessível
    pg.evaluate("ui.role='a'; ui.a.tab='conteudo'; render()"); pg.wait_for_timeout(300)
    sem = pg.evaluate("[...document.querySelectorAll('#stage select')].filter(s => !s.getAttribute('aria-label') && !s.closest('label')).length")
    assert sem == 0, sem
    print('rótulos acessíveis: ok')

    # 5) atualização sozinha: espera a consulta acabar e depois recarrega
    def nova_versao(route):
        if '?u=' in route.request.url:
            r = route.fetch(); route.fulfill(response=r, body=r.text().replace(pg.evaluate('MEDUP_CONFIG.version'), '9.9.9'))
        else: route.continue_()
    pg.route('**/js/config.js*', nova_versao)
    pg.evaluate("window.__marca = 1; ui.role='p'; ui.p.sheet=null; ui.p.curQ='x'; ui.p.s='call'; updCheck()"); pg.wait_for_timeout(1000)
    assert pg.evaluate("window.__marca === 1 && UPD.v === '9.9.9'"), 'recarregou no meio da consulta'
    with pg.expect_navigation(timeout=15000):
        pg.evaluate("ui.p.curQ=null; ui.p.s='home'; updTry()")
    print('atualização sozinha: ok')

    # 6) horário de Brasília em qualquer fuso: São Luís, Manaus (−1 h) e Lisboa (+3 h) veem as mesmas horas
    def relogio(tz):
        cx = b.new_context(viewport={'width': W, 'height': H}, timezone_id=tz, service_workers='block')
        cx.route('**/fonts.g*/**', lambda r: r.abort()); cx.route('https://xrejrjdlsvlnjrravlxd.supabase.co/rest/v1/rpc/*', mock.handle); cx.route('**/api/turn*', mock.api_turn)
        px = cx.new_page(); px.goto(f'http://localhost:8790/?w={WS}'); px.wait_for_timeout(1300)
        v = px.evaluate("""(() => { const t = at('2026-12-18', '10:00'); const doc = D.doctors.find(d => d.role !== 'especialista') || D.doctors[0];
          let dia = null; for (let i = 1; i < 8 && !dia; i++) { const d = ymd(addDays(Date.now(), i)); if (freeSlots(refDoc(), d, ['teleconsulta', 'retorno']).length) dia = d; }
          return { iso: t.toISOString(), hm: hm(t), ymd: ymd(t), dd: ddmm(t), wd: wday(parseYmd('2026-12-18')), meia: ymd(at('2026-12-18', '23:30')),
                   idade: ageFrom('1990-12-19'), hoje: today(), slots: dia + ' ' + freeSlots(refDoc(), dia, ['teleconsulta', 'retorno']).map(x => x.t).join(','),
                   ag: D.appointments.slice(0, 5).map(a => hm(a.starts_at) + ' ' + ymd(a.starts_at)).join('|') }; })()""")
        cx.close(); return v
    sp, mao, lis = relogio('America/Sao_Paulo'), relogio('America/Manaus'), relogio('Europe/Lisbon')
    print('São Paulo', sp); print('Manaus   ', mao)
    assert len(sp['slots']) > 15, sp['slots']
    assert sp['iso'] == '2026-12-18T13:00:00.000Z' and sp['hm'] == '10:00' and sp['dd'] == '18/12' and sp['wd'] == 5 and sp['meia'] == '2026-12-18', sp
    for k in ('iso', 'hm', 'ymd', 'dd', 'wd', 'meia', 'idade', 'hoje', 'slots', 'ag'):
        assert sp[k] == mao[k] == lis[k], (k, sp[k], mao[k], lis[k])
    print('horário de Brasília em qualquer fuso: ok')

    print('scrollW', pg.evaluate('document.documentElement.scrollWidth'), W)
    print('ERRS', errs)
    assert not errs, errs
    print('OK auditoria')
