# Teste de ponta a ponta do MedUp: python3 tests/fluxo_completo.py LARGURA ALTURA TAG (com o app servido em http://localhost:8790)
import sys, os, json, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import mock_banco as mock
from playwright.sync_api import sync_playwright
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (1400,900)
tag=sys.argv[3] if len(sys.argv)>3 else 'd'
errs=[]
def shot(pg,n): pg.screenshot(path=f'/tmp/q_{tag}_{n}.png')
def limpa(pg):   # o alarme de remédio pode tocar a qualquer hora (depende do relógio): toma a dose e segue
    for _ in range(3):
        if pg.locator('.sheet-bg.alarm').count(): pg.click('.sheet [data-a="dose"][data-v="tomei"]'); pg.wait_for_timeout(200)
        if pg.locator('.toast').count(): pg.evaluate("document.querySelectorAll('.toast').forEach(t=>t.remove())")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium') if os.path.exists('/opt/pw-browsers/chromium') else p.chromium.launch()
    ctx=b.new_context(viewport={'width':W,'height':H},timezone_id='America/Sao_Paulo')
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort()); ctx.route('**/fonts.gstatic.com/**',lambda r:r.abort())
    ctx.route('https://nukdhyvnotaxibfiflel.supabase.co/rest/v1/rpc/*',mock.handle)
    ctx.route('**/api/turn*', mock.api_turn)
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append('PAGE '+str(e))); pg.on('console',lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8790/?w=11111111-2222-4333-8444-555555555555'); pg.wait_for_timeout(1200)
    shot(pg,'01welcome')
    pg.click('[data-a="p-go"][data-s="plans"]'); pg.wait_for_timeout(200)
    pg.click('[data-a="pickplan"][data-v="casa"]'); pg.click('[data-a="plan-next"]'); pg.wait_for_timeout(200); shot(pg,'02pay')
    pg.click('[data-a="pay"]'); pg.wait_for_timeout(1700); limpa(pg); shot(pg,'03home')
    assert pg.locator('text=Vídeo do dia').count()+pg.locator('text=VÍDEO DO DIA').count()>0, 'sem video'
    # remédios
    limpa(pg); pg.click('[data-a="p-tab"][data-v="meds"]'); pg.wait_for_timeout(200); limpa(pg); shot(pg,'04meds')
    limpa(pg); pg.click('[data-a="alarm-test"]'); pg.wait_for_timeout(200); shot(pg,'05alarm')
    pg.click('.sheet [data-a="dose"][data-v="tomei"]'); pg.wait_for_timeout(300)
    # chat
    pg.click('[data-a="p-go-chat"] >> nth=0'); pg.wait_for_timeout(200)
    for q in ['Esqueci de tomar a Losartana','Anota pressão 12 por 8','adicionar Vitamina D 2000 UI às 9h','posso tomar com cerveja?','estou com dor no peito']:
        pg.fill('#chatq',q); pg.press('#chatq','Enter'); pg.wait_for_timeout(900)
    shot(pg,'06chat')
    txt=pg.inner_text('#stage'); 
    for must in ['Não tome duas doses','Anotei sua pressão 12/8','Vitamina D','Não consigo avaliar','192']: assert must in txt, must
    pg.locator('[data-a="ai-act"]', has_text='Conferir e salvar').first.click(); pg.wait_for_timeout(250); shot(pg,'07medform')
    assert pg.input_value('#mf-name')=='Vitamina D' and '09:00' in pg.input_value('#mf-times'), (pg.input_value('#mf-name'),pg.input_value('#mf-times'))
    pg.fill('#mf-stock','30'); pg.click('[data-a="med-save"]'); pg.wait_for_timeout(300)
    assert 'Vitamina D' in pg.inner_text('#stage')
    # agendar com Dra. Helena
    limpa(pg); pg.click('[data-a="p-tab"][data-v="agenda"]'); pg.wait_for_timeout(200)
    pg.locator('[data-a="p-book"]').first.click(); pg.wait_for_timeout(250)
    pg.locator('[data-a="bk"][data-k="slot"]').first.click(); pg.wait_for_timeout(150); shot(pg,'08book')
    pg.click('[data-a="book"]'); pg.wait_for_timeout(300); shot(pg,'09agenda')
    assert pg.locator('[data-a="ap-confirm"]').count()>=1
    pg.locator('[data-a="ap-confirm"]').first.click(); pg.wait_for_timeout(200)
    # especialista
    pg.click('[data-a="p-go-spec"] >> nth=0'); pg.wait_for_timeout(200)
    pg.locator('[data-a="p-book"]').nth(1).click(); pg.wait_for_timeout(200)
    if pg.locator('[data-a="bk"][data-k="slot"]').count():
        pg.locator('[data-a="bk"][data-k="slot"]').first.click(); pg.click('[data-a="book"]'); pg.wait_for_timeout(250)
    # plantão
    limpa(pg); pg.click('[data-a="p-tab"][data-v="home"]'); pg.click('[data-a="sos"]'); pg.wait_for_timeout(150)
    assert pg.locator('[data-a="tri-send"]').is_disabled()
    for sy in ['Febre','Tosse','Dor de cabeça']: pg.click(f'[data-a="tri"][data-k="sym"][data-v="{sy}"]'); pg.wait_for_timeout(80)
    pg.click('[data-a="tri"][data-k="sym"][data-v="Dor de cabeça"]'); pg.wait_for_timeout(80)   # desmarca
    pg.click('[data-a="tri"][data-k="sym"][data-v="Outro"]'); pg.wait_for_timeout(120); pg.fill('#tri-other','Cansaço')
    pg.click('[data-a="tri"][data-k="since"][data-v="1 a 2 dias"]'); pg.wait_for_timeout(80)
    assert pg.input_value('#tri-other')=='Cansaço', 'texto do Outro sumiu'
    shot(pg,'09btriage')
    pg.click('[data-a="tri-send"]'); pg.wait_for_timeout(400); shot(pg,'10calling')
    qq=[q for q in mock.DB['11111111-2222-4333-8444-555555555555']['queue']][-1]
    assert qq['symptom']=='Febre, Tosse, Cansaço' and qq['since_label']=='1 a 2 dias', qq
    sel='[data-a="role"][data-v="d"]' if W>820 else '#mbar [data-a="role"][data-v="d"]'
    pg.click(sel); pg.wait_for_timeout(300); shot(pg,'11dochome')
    pg.locator('[data-a="d-accept"]').first.click(); pg.wait_for_timeout(300); shot(pg,'12call')
    pg.fill('#dnotes','Febre há 1 dia, sem sinais de alarme. Conduta sintomática.')
    pg.click('[data-a="d-sheet"][data-v="receita"]'); pg.wait_for_timeout(150)
    pg.fill('#rx-q','amoxi'); pg.wait_for_timeout(100); pg.click('[data-a="rx-drug"][data-v="amoxicilina"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(120)
    assert 'duração' in pg.inner_text('.toast'), 'antibiótico sem duração passou'
    pg.click('[data-a="rx-d"][data-v="7"]'); pg.wait_for_timeout(120)
    assert '21 cápsulas' in pg.inner_text('#rx-prev'), pg.inner_text('#rx-prev')
    pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    pg.fill('#rx-q','febre'); pg.wait_for_timeout(100); pg.click('[data-a="rx-drug"][data-v="dipirona"]'); pg.wait_for_timeout(150)
    shot(pg,'12breceita'); pg.click('[data-a="rx-add"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="d-issue"][data-v="receita"]'); pg.wait_for_timeout(250)
    pg.click('[data-a="d-end"]'); pg.wait_for_timeout(300)
    # agenda do médico
    pg.click('[data-a="d-tab"][data-v="agenda"]'); pg.wait_for_timeout(200); shot(pg,'13agday')
    pg.click('[data-a="ag-seg"][data-v="semana"]'); pg.wait_for_timeout(150); shot(pg,'14agweek')
    pg.click('[data-a="ag-seg"][data-v="horarios"]'); pg.wait_for_timeout(150)
    pg.click('[data-a="d-sheet"][data-v="rule"]'); pg.wait_for_timeout(150); pg.select_option('#r-wd','6'); pg.fill('#r-s','09:00'); pg.fill('#r-e','12:00'); pg.click('[data-a="rule-save"]'); pg.wait_for_timeout(200); shot(pg,'15aghours')
    assert 'Sábado' in pg.inner_text('#stage')
    pg.click('[data-a="d-sheet"][data-v="exc"]'); pg.wait_for_timeout(150); pg.fill('#x-r','Curso'); pg.click('[data-a="exc-save"]'); pg.wait_for_timeout(200)
    pg.click('[data-a="ag-seg"][data-v="plantoes"]'); pg.wait_for_timeout(150); shot(pg,'16agshift')
    if pg.locator('[data-a="shift-swap"]').count(): pg.locator('[data-a="shift-swap"]').first.click(); pg.wait_for_timeout(150)
    pg.click('[data-a="d-sheet"][data-v="who"]'); pg.wait_for_timeout(150); pg.locator('[data-a="d-as"]').nth(3).click(); pg.wait_for_timeout(200); shot(pg,'17agspec')
    # gestão
    sel='[data-a="role"][data-v="a"]' if W>820 else '#mbar [data-a="role"][data-v="a"]'
    pg.click(sel); pg.wait_for_timeout(300); shot(pg,'18admin')
    pg.click('[data-a="a-tab"][data-v="escala"]'); pg.wait_for_timeout(200); shot(pg,'19escala')
    s=pg.locator('select[data-a2="a-assign"]')
    if s.count(): s.first.select_option(index=1); pg.wait_for_timeout(200)
    pg.click('[data-a="a-tab"][data-v="medicos"]'); pg.wait_for_timeout(150)
    if pg.locator('[data-a="a-validate"]').count(): pg.locator('[data-a="a-validate"]').first.click(); pg.wait_for_timeout(150)
    shot(pg,'20medicos')
    pg.click('[data-a="a-tab"][data-v="conteudo"]'); pg.wait_for_timeout(150); shot(pg,'21conteudo')
    pg.click('[data-a="a-sheet"][data-v="video"]'); pg.wait_for_timeout(150); pg.fill('#nv-t','Como usar a bombinha de asma'); pg.click('[data-a="a-vsave"]'); pg.wait_for_timeout(200)
    assert 'bombinha' in pg.inner_text('#stage')
    # paciente: resumo e lembretes da receita
    sel='[data-a="role"][data-v="p"]' if W>820 else '#mbar [data-a="role"][data-v="p"]'
    pg.click(sel); pg.wait_for_timeout(300); limpa(pg); shot(pg,'22summary')
    if pg.locator('[data-a="med-from-doc"]').count():
        pg.locator('[data-a="med-from-doc"]').first.click(); pg.wait_for_timeout(200); shot(pg,'23fromdoc')
        print('from doc name', pg.input_value('#mf-name'), pg.input_value('#mf-times'))
    pg.wait_for_timeout(3500)  # um ciclo de sincronização
    st=mock.DB['11111111-2222-4333-8444-555555555555']
    print('rev',st['rev'],'subs',len(st['subscriptions']),'appts',len(st['appointments']),'queue',[q['status'] for q in st['queue']],'docs',len(st['documents']),'meds',[m['name'] for m in st['medications']],'rules',len(st['rules']),'exc',len(st['exceptions']),'videos',len(st['videos']),'ai',len(st['ai']))
    print('scrollW',pg.evaluate('document.documentElement.scrollWidth'),W)
    b.close()
print('ERRS',errs[:10])
