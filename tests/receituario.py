# Receituário com posologia da bula: adulto, criança (cálculo por peso), dose acima da bula, idade contraindicada,
# antibiótico em receita separada e receita estruturada no app do paciente.
# Uso: python3 tests/receituario.py LARGURA ALTURA TAG   (app servido em http://localhost:8790)
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mock_banco as mock
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1400, 900)
tag = sys.argv[3] if len(sys.argv) > 3 else 'd'
WS = '33333333-4444-4555-8666-777777777777'
errs = []
def shot(pg, n): pg.screenshot(path=f'/tmp/rx_{tag}_{n}.png')
def limpa(pg):
    for _ in range(3):
        if pg.locator('.sheet-bg.alarm').count(): pg.click('.sheet [data-a="dose"][data-v="tomei"]'); pg.wait_for_timeout(200)
        if pg.locator('.toast').count(): pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
def role(pg, v): limpa(pg); pg.click(f'[data-a="role"][data-v="{v}"]' if W > 820 else f'#mbar [data-a="role"][data-v="{v}"]'); pg.wait_for_timeout(250); limpa(pg)
with sync_playwright() as p:
    exe = '/opt/pw-browsers/chromium' if os.path.exists('/opt/pw-browsers/chromium') else None
    b = p.chromium.launch(executable_path=exe)
    ctx = b.new_context(viewport={'width': W, 'height': H}, timezone_id='America/Sao_Paulo')
    ctx.route('**/fonts.googleapis.com/**', lambda r: r.abort()); ctx.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    ctx.route('https://xrejrjdlsvlnjrravlxd.supabase.co/rest/v1/rpc/*', mock.handle)
    ctx.route('**/api/turn*', mock.api_turn)
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGE ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:8790/?w={WS}'); pg.wait_for_timeout(1200)
    pg.click('[data-a="p-go"][data-s="plans"]'); pg.click('[data-a="pickplan"][data-v="familia"]'); pg.click('[data-a="plan-next"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="pay"]'); pg.wait_for_timeout(1700); limpa(pg)
    # plantão para a Ana (4 anos)
    pg.click('[data-a="sos"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="tri"][data-k="who"][data-v="Ana"]'); pg.click('[data-a="tri"][data-k="sym"][data-v="Febre"]'); pg.click('[data-a="tri-send"]'); pg.wait_for_timeout(300)
    role(pg, 'd'); pg.locator('[data-a="d-accept"]').first.click(); pg.wait_for_timeout(300)
    pg.click('[data-a="d-sheet"][data-v="receita"]'); pg.wait_for_timeout(200)
    t = pg.inner_text('.sheet'); assert '4 anos' in t and 'informe o peso' in t.lower(), t[:300]
    # dipirona sem peso: pede peso; com 16 kg: faixa 16–23 kg = 15 gotas, máx 60/dia
    pg.fill('#rx-q', 'dipi'); pg.click('[data-a="rx-drug"][data-v="dipirona"]'); pg.wait_for_timeout(150)
    assert pg.locator('.opt.on[data-v="gt"]').count() == 1, ('criança deveria cair nas gotas', errs, pg.evaluate("JSON.stringify(ui.d.rx && {anos:ui.d.rx.anos,cur:ui.d.rx.cur})"))
    assert 'Informe o peso' in pg.inner_text('.rxcard')
    pg.fill('#rx-kg', '16'); pg.wait_for_timeout(250)
    assert pg.input_value('#rx-dose') == '15', pg.input_value('#rx-dose')
    assert '16 a 23 kg' in pg.inner_text('.bap'), pg.inner_text('.bap')
    assert 'Dentro da posologia da bula' in pg.inner_text('#rx-calc'), pg.inner_text('#rx-calc')
    shot(pg, '01dipirona_crianca')
    # dose acima da bula: 30 gotas -> bloqueia até confirmar
    pg.fill('#rx-dose', '30'); pg.wait_for_timeout(150)
    assert 'acima do máximo' in pg.inner_text('#rx-calc').lower(), pg.inner_text('#rx-calc')
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    assert pg.locator('.rxcard').count() == 1, 'adicionou dose acima sem confirmar'
    shot(pg, '02acima'); pg.locator('#rx-form').screenshot(path=f'/tmp/rx_{tag}_02form.png')
    pg.click('[data-a="rx-bula"]'); pg.wait_for_timeout(150); assert pg.input_value('#rx-dose') == '15'
    pg.click('[data-a="rx-d"][data-v="3"]'); pg.wait_for_timeout(100)
    prev = pg.inner_text('#rx-prev'); assert 'Tomar 15 gotas por via oral de 6 em 6 horas, se dor ou febre, por até 3 dias (no máximo 4 vezes ao dia)' in prev, prev
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    # comprimido de dipirona para criança: erro de idade
    pg.fill('#rx-q', 'dipirona'); pg.click('[data-a="rx-drug"][data-v="dipirona"]'); pg.wait_for_timeout(100); pg.click('[data-a="rx-ap"][data-v="cp500"]'); pg.wait_for_timeout(120)
    assert 'só acima de 15 anos' in pg.inner_text('.rxcard'); pg.click('[data-a="rx-back"]'); pg.wait_for_timeout(100)
    # amoxicilina suspensão 250 mg/5 mL: 50 mg/kg/dia -> 266,7 mg -> 5,3 mL de 8/8h
    pg.fill('#rx-q', 'amoxicilina'); pg.click('[data-a="rx-drug"][data-v="amoxicilina"]'); pg.wait_for_timeout(150)
    assert pg.locator('.opt.on[data-v="s250"]').count() == 1
    assert pg.input_value('#rx-dose') == '5,3', pg.input_value('#rx-dose')
    pg.fill('#rx-aj', '100'); pg.wait_for_timeout(200)
    assert 'Acima da dose usual' in pg.inner_text('#rx-calc'), pg.inner_text('#rx-calc')
    pg.fill('#rx-aj', '50'); pg.wait_for_timeout(200)
    pg.click('[data-a="rx-d"][data-v="10"]'); pg.wait_for_timeout(100)
    assert '2 frascos de 150 mL' in pg.inner_text('#rx-prev') or '1 frasco de 150 mL' in pg.inner_text('#rx-prev'), pg.inner_text('#rx-prev')
    shot(pg, '03amox_crianca'); pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    # ibuprofeno + aviso de dengue
    pg.fill('#rx-q', 'ibupro'); pg.click('[data-a="rx-drug"][data-v="ibuprofeno"]'); pg.wait_for_timeout(150)
    assert pg.input_value('#rx-dose') == '16' and 'dengue' in pg.inner_text('#rx-calc'), (pg.input_value('#rx-dose'), pg.inner_text('#rx-calc'))
    pg.click('[data-a="rx-back"]'); pg.wait_for_timeout(100)
    assert pg.locator('.rxi').count() == 2
    shot(pg, '04lista')
    pg.click('[data-a="d-issue"][data-v="receita"]'); pg.wait_for_timeout(400)
    docs = [d for d in mock.DB[WS]['documents'] if d.get('items')]
    assert len(docs) == 2 and sorted(d['title'].split(' — ')[0] for d in docs) == ['Receita', 'Receita de antimicrobiano'], [d['title'] for d in docs]
    amox = [d for d in docs if 'antimicrobiano' in d['title']][0]['items'][0]
    assert amox['dose'] == 5.3 and amox['h'] == 8 and amox['dias'] == 10 and amox['atm'], amox
    # adulto: Marina (34) com losartana em uso -> alerta de interação com ibuprofeno
    pg.click('[data-a="d-end"]'); pg.wait_for_timeout(300)
    role(pg, 'p'); pg.wait_for_timeout(200); limpa(pg)
    shot(pg, '05resumo')
    assert pg.locator('[data-a="med-from-doc"]').count() >= 1
    pg.locator('[data-a="med-from-doc"]').first.click(); pg.wait_for_timeout(200)
    assert pg.input_value('#mf-name').startswith('Amoxicilina'), pg.input_value('#mf-name')
    print('lembrete', pg.input_value('#mf-name'), pg.input_value('#mf-dose'), pg.input_value('#mf-times'))
    pg.click('[data-a="p-back"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="sum-done"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="p-tab"][data-v="docs"]'); pg.wait_for_timeout(150)
    pg.locator('[data-a="viewdoc"]', has_text='antimicrobiano').first.click(); pg.wait_for_timeout(200)
    t = pg.inner_text('#stage'); assert 'USO ORAL' in t and 'válida por 10 dias' in t and 'Amoxicilina 250 mg/5 mL' in t, t[:500]
    shot(pg, '06doc_paciente')
    pg.click('[data-a="p-back"]'); pg.click('[data-a="p-tab"][data-v="home"]'); pg.click('[data-a="sos"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="tri"][data-k="sym"][data-v="Tosse"]'); pg.click('[data-a="tri-send"]'); pg.wait_for_timeout(300)
    role(pg, 'd'); pg.locator('[data-a="d-accept"]').first.click(); pg.wait_for_timeout(300)
    pg.click('[data-a="d-sheet"][data-v="receita"]'); pg.wait_for_timeout(200)
    assert '34 anos' in pg.inner_text('.rxpt')
    pg.fill('#rx-q', 'ibuprofeno'); pg.click('[data-a="rx-drug"][data-v="ibuprofeno"]'); pg.wait_for_timeout(150)
    assert pg.locator('.opt.on[data-v="cp400"]').count() == 1, 'adulto deveria cair no comprimido'
    t = pg.inner_text('#rx-calc'); assert 'losartana' in t.lower(), t
    shot(pg, '07interacao'); pg.locator('#rx-form').screenshot(path=f'/tmp/rx_{tag}_07form.png')
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    pg.fill('#rx-q', 'diarreia'); pg.click('[data-a="rx-drug"][data-v="loperamida"]'); pg.wait_for_timeout(150)
    prev = pg.inner_text('#rx-prev'); assert 'após cada evacuação líquida' in prev and 'No máximo 8 comprimidos por dia' in prev, prev
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="rx-free"]'); pg.fill('#rx-lnome', 'Soro fisiológico 0,9% — frasco'); pg.fill('#rx-llinha', 'Pingar 2 gotas em cada narina 4 vezes ao dia.'); pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    assert pg.locator('.rxi').count() == 3
    pg.click('[data-a="d-issue"][data-v="receita"]'); pg.wait_for_timeout(300)
    print('docs', len([d for d in mock.DB[WS]['documents'] if d.get('items')]), 'scrollW', pg.evaluate('document.documentElement.scrollWidth'), W)
    b.close()
bad = [e for e in errs if 'fonts.g' not in e and 'ERR_FAILED' not in e]
print('ERRS', bad[:10]); assert not bad, bad
print('OK receituário')
