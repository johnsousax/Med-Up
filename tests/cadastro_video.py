# Cadastro simulado + videochamada real entre dois navegadores (câmera falsa do Chromium).
# Uso: python3 tests/cadastro_video.py LARGURA ALTURA TAG   (app servido em http://localhost:8790)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mock_banco as mock
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1400, 900)
tag = sys.argv[3] if len(sys.argv) > 3 else 'd'
WS = '22222222-3333-4444-8555-666666666666'
errs = []
def shot(pg, n): pg.screenshot(path=f'/tmp/cv_{tag}_{n}.png')
def viacep(route):
    cep = route.request.url.split('/ws/')[1].split('/')[0]
    body = {'erro': 'true'} if cep == '00000000' else {'cep': cep[:5] + '-' + cep[5:], 'logradouro': 'Rua Grande', 'bairro': 'Centro', 'localidade': 'São Luís', 'uf': 'MA'}
    route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(body))
def wait_for(pg, js, t=20):
    end = time.time() + t
    while time.time() < end:
        if pg.evaluate(js): return True
        pg.wait_for_timeout(250)
    return False
with sync_playwright() as p:
    exe = '/opt/pw-browsers/chromium' if os.path.exists('/opt/pw-browsers/chromium') else None
    b = p.chromium.launch(executable_path=exe, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    def ctx_new():
        c = b.new_context(viewport={'width': W, 'height': H}, timezone_id='America/Sao_Paulo', permissions=['camera', 'microphone', 'clipboard-read', 'clipboard-write'])
        c.route('**/fonts.googleapis.com/**', lambda r: r.abort()); c.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        c.route('https://nukdhyvnotaxibfiflel.supabase.co/rest/v1/rpc/*', mock.handle)
        c.route('**/api/turn*', mock.api_turn)
        c.route('**/c/*', mock.rota_curta)
        c.route('https://viacep.com.br/ws/**', viacep)
        # servidor de retransmissão (TURN) simulado: o app busca as credenciais por chave, como na Metered
        def cfg(route):
            r = route.fetch(); route.fulfill(response=r, body=r.text() + "\nMEDUP_CONFIG.turnApi = 'https://medup-teste.metered.live/api/v1/turn/credentials?apiKey=teste';\n")
        c.route('**/js/config.js*', cfg)
        c.route('https://medup-teste.metered.live/**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'},
                body=json.dumps([{'urls': 'turn:127.0.0.1:3478', 'username': 'teste', 'credential': 'teste'}])))
        return c
    cp, cd = ctx_new(), ctx_new()
    pp = cp.new_page(); pd = cd.new_page()
    for pg, n in ((pp, 'P'), (pd, 'D')):
        pg.on('pageerror', lambda e, n=n: errs.append(n + ' PAGE ' + str(e)))
        pg.on('console', lambda m, n=n: errs.append(n + ' CONSOLE ' + m.text) if m.type in ('error', 'warning') and 'recusada' in m.text or m.type == 'error' else None)
    pp.goto(f'http://localhost:8790/?w={WS}'); pp.wait_for_timeout(1200)
    # ---- cadastro ----
    pp.click('[data-a="p-go"][data-s="signup"]'); pp.wait_for_timeout(200); shot(pp, '01signup')
    pp.click('[data-a="su-next"]'); pp.wait_for_timeout(200)
    assert pp.locator('.ferr').count() >= 5, 'validação não apareceu'
    pp.fill('#su-name', 'Ana Paula Souza')
    pp.type('#su-cpf', '52998224726')                      # dígito errado
    pp.fill('#su-birth', '1990-05-10')
    pp.type('#su-phone', '98988887777')
    pp.fill('#su-email', 'ana@exemplo.com')
    pp.type('#su-cep', '65010000'); pp.wait_for_timeout(500)
    assert pp.input_value('#su-street') == 'Rua Grande' and pp.input_value('#su-city') == 'São Luís', 'CEP não preencheu'
    assert pp.input_value('#su-cpf') == '529.982.247-26' and pp.input_value('#su-phone') == '(98) 98888-7777', (pp.input_value('#su-cpf'), pp.input_value('#su-phone'))
    pp.fill('#su-num', '45'); pp.fill('#su-comp', 'Apto 3')
    pp.click('[data-a="su-next"]'); pp.wait_for_timeout(200)
    assert 'CPF inválido' in pp.inner_text('#stage'), 'CPF errado passou'
    pp.fill('#su-cpf', ''); pp.type('#su-cpf', '52998224725')
    shot(pp, '02signup_ok')
    pp.click('[data-a="su-next"]'); pp.wait_for_timeout(250); shot(pp, '03verify')
    code = pp.inner_text('.card b.mono')
    pp.fill('#su-codeIn', '000000'); pp.click('[data-a="su-verify"]'); pp.wait_for_timeout(150)
    assert 'Código incorreto' in pp.inner_text('#stage')
    pp.fill('#su-codeIn', code); pp.click('[data-a="su-verify"]'); pp.wait_for_timeout(200); shot(pp, '04consent')
    assert pp.locator('[data-a="su-finish"]').is_disabled()
    pp.click('[data-a="sheet"][data-v="terms-termos"]'); pp.wait_for_timeout(150)
    assert 'não é plano de saúde' in pp.inner_text('#stage').replace('Não', 'não'); pp.click('[data-a="sheet-close"]'); pp.wait_for_timeout(150)
    for k in ['termos', 'priv', 'tele', 'ia']: pp.check(f'#su-c-{k}')
    assert not pp.locator('[data-a="su-finish"]').is_disabled()
    pp.click('[data-a="su-finish"]'); pp.wait_for_timeout(300); shot(pp, '05plans')
    pp.click('[data-a="pickplan"][data-v="essencial"]'); pp.click('[data-a="plan-next"]'); pp.wait_for_timeout(200)
    pp.click('[data-a="pay"]'); pp.wait_for_timeout(1800); shot(pp, '06home')
    assert 'Ana' in pp.inner_text('#stage'), 'nome novo não aparece na home'
    pp.click('[data-a="p-tab"][data-v="perfil"]'); pp.wait_for_timeout(200); shot(pp, '07perfil')
    t = pp.inner_text('#stage'); assert '***.***.247-25' in t and 'Rua Grande, 45' in t and 'verificado' in t, t[:400]
    pp.wait_for_timeout(1500)
    st = mock.DB[WS]
    acc = st['accounts'][-1]
    assert acc['cpf_masked'] == '***.***.247-25' and '52998224725' not in json.dumps(st), 'CPF completo foi para o banco'
    assert acc['consents']['termos'] and acc['consents']['ia'] and not acc['consents']['wpp'], acc['consents']
    assert [x['name'] for x in st['patients'] if x.get('relation') == 'titular'] == ['Ana Paula Souza']
    # ---- videochamada pelo link do médico ----
    pp.click('[data-a="p-tab"][data-v="home"]'); pp.click('[data-a="sos"]'); pp.wait_for_timeout(150)
    pp.click('[data-a="tri"][data-k="sym"][data-v="Febre"]'); pp.click('[data-a="tri-send"]'); pp.wait_for_timeout(800); shot(pp, '08calling')
    assert 'Teste de vídeo de verdade' in pp.inner_text('#stage')
    # o link aparece na tela, com WhatsApp e Copiar (envio manual)
    pp.wait_for_selector('#doc-link', timeout=5000)   # o convite é gerado no servidor
    shown = pp.input_value('#doc-link')
    import re as _re
    assert _re.fullmatch(r'http://localhost:8790/c/[A-HJ-NP-Z2-9]{10}', shown) and len(shown) < 50, shown
    assert pp.evaluate('WS') not in shown, 'o link do médico levou a chave do ambiente'
    wa = pp.get_attribute('[data-a="doc-link-wa"]', 'href')
    from urllib.parse import unquote
    assert wa.startswith('https://wa.me/?text=') and shown in unquote(wa) and 'Ana está no plantão MedUp. Atender: ' + shown == unquote(wa).split('text=')[1], unquote(wa)
    cp.route('https://wa.me/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<p>wa</p>'))
    with cp.expect_page() as popup:
        pp.click('[data-a="doc-link-wa"]')
    wap = popup.value; wap.wait_for_load_state()
    assert wap.url.startswith('https://wa.me/?text='), wap.url
    print('WhatsApp abriu', unquote(wap.url)[:120]); wap.close()
    pp.wait_for_timeout(900)
    assert pp.evaluate("ui.p.linkSent === true") and 'Link enviado' in pp.inner_text('.vtip'), 'não marcou o link enviado'
    # depois de enviar, o link e os botões continuam lá (não vira só "Enviar de novo")
    assert pp.locator('#doc-link').count() == 1 and pp.locator('[data-a="doc-link-wa"]').count() == 1 and pp.locator('[data-a="copy-doc-link"]').count() == 1
    pp.click('[data-a="copy-doc-link"]'); pp.wait_for_timeout(400)
    link = pp.evaluate("navigator.clipboard.readText()")
    print('link do médico', link)
    assert link == shown, (link, shown)
    assert 'Link copiado' in pp.inner_text('#stage'), 'sem aviso de link copiado'
    shot(pp, '08b_link_enviado')
    pd.goto(link); pd.wait_for_timeout(1500); shot(pd, '09a_login')
    # médico convidado: cria o acesso com nome, e-mail e senha (o convite mostra só o primeiro nome do paciente)
    assert 'Criar seu acesso' in pd.inner_text('#stage') and 'Ana' in pd.inner_text('#stage'), pd.inner_text('#stage')[:300]
    assert '/c/' not in pd.url and pd.url.rstrip('/').endswith('8790'), ('convite continuou na barra', pd.url)
    pd.fill('#li-name', 'Dra. Teste Convite'); pd.fill('#li-email', 'dra.teste@exemplo.com'); pd.fill('#li-pass', '123')
    pd.click('[data-a="li-go"]'); pd.wait_for_timeout(200)
    assert '8 caracteres' in pd.inner_text('#stage'), 'aceitou senha curta'
    pd.fill('#li-pass', 'senha-forte-1'); pd.click('[data-a="li-go"]'); pd.wait_for_timeout(1800); shot(pd, '09doc_link')
    assert pd.evaluate("isMember() && !!AUTH && AUTH.role === 'medico' && WS === null"), 'médico entrou sem sessão de membro'
    assert pd.evaluate("D.accounts.length === 0 && D.ai.length === 0"), 'médico recebeu dados do cadastro/assistente do paciente'
    assert pd.locator('#mbar [data-v="p"], #side [data-v="p"]').count() == 0, 'médico vê o app do paciente'
    assert pd.locator('.call.inc').count() == 1 and 'Ana Paula Souza' in pd.inner_text('.call.inc'), pd.inner_text('#stage')[:300]
    assert '&q=' not in pd.url, 'link continuou com a chamada na barra'
    pd.click('.call.inc [data-a="d-accept"]')
    con = lambda pg, s: wait_for(pg, f"(()=>{{const v=document.getElementById('rv-{s}');return !!(v&&v.videoWidth>0&&RTC.{s}&&RTC.{s}.state==='connected')}})()", 30)
    ok_d = con(pd, 'd'); ok_p = con(pp, 'p')
    pd.wait_for_timeout(1200); shot(pd, '10doc_call'); shot(pp, '11pat_call')
    print('estado', pd.evaluate("RTC.d&&RTC.d.state"), pp.evaluate("RTC.p&&RTC.p.state"), 'vídeo', pd.evaluate("(document.getElementById('rv-d')||{}).videoWidth"), pp.evaluate("(document.getElementById('rv-p')||{}).videoWidth"))
    print('status', pd.inner_text('.rtcst'), '|', pp.inner_text('.rtcst'))
    assert ok_d and ok_p, 'vídeo não conectou'
    # qualidade adaptativa: começa no nível normal, áudio com prioridade
    pd.wait_for_timeout(800)
    prm = pd.evaluate("JSON.stringify(RTC.d.pc.getSenders().filter(x=>x.track).map(x=>({k:x.track.kind, e:x.getParameters().encodings[0]})))")
    print('envio', prm)
    pj = json.loads(prm); vid = [x for x in pj if x['k'] == 'video'][0]['e']; aud = [x for x in pj if x['k'] == 'audio'][0]['e']
    assert vid.get('maxBitrate') == 600000 and aud.get('priority') == 'high', prm
    # internet ruim no médico: desce até só áudio, a chamada continua; depois volta o vídeo
    pd.evaluate("rtcSetLevel(RTC.d, 3)"); pd.wait_for_timeout(1500)
    assert pd.evaluate("RTC.d.pc.getSenders().find(x=>x.track&&x.track.kind==='video').getParameters().encodings[0].active === false")
    assert 'só áudio' in pd.inner_text('.rtcst'), pd.inner_text('.rtcst')
    assert pd.evaluate("RTC.d.state") == 'connected' and pp.evaluate("RTC.p.state") == 'connected'
    pd.evaluate("rtcSetLevel(RTC.d, 0)")
    assert wait_for(pp, "(()=>{const v=document.getElementById('rv-p');return v&&v.videoWidth>0&&!v.paused})()", 10), 'vídeo não voltou'
    pd.wait_for_timeout(2500)
    assert pd.inner_text('.rtcst') == 'Vídeo conectado', pd.inner_text('.rtcst')
    # perda de pacotes simulada: o app desce de nível sozinho e avisa
    pd.evaluate("(()=>{const pc=RTC.d.pc; pc._gs=pc.getStats.bind(pc); pc.getStats=async()=>new Map([['x',{type:'remote-inbound-rtp',kind:'video',fractionLost:0.2,roundTripTime:0.9}]]); RTC.d.qAt=0;})()")
    assert wait_for(pd, "RTC.d.q >= 1", 10), 'não baixou a qualidade com internet ruim'
    assert 'Internet fraca' in pd.inner_text('.rtcst'), pd.inner_text('.rtcst')
    print('internet ruim → nível', pd.evaluate("RTC.d.q"), '|', pd.inner_text('.rtcst'))
    pd.evaluate("(()=>{const pc=RTC.d.pc; pc.getStats=pc._gs;})()"); pd.evaluate("rtcSetLevel(RTC.d, 0)"); pd.wait_for_timeout(1200)
    print('qualidade adaptativa ok, nível', pd.evaluate("RTC.d.q"), 'stats', pd.evaluate("JSON.stringify(RTC.d.qStat||{})"))
    # os dois lados usaram a retransmissão configurada e gravaram o diagnóstico da rede
    for pg, sd in ((pd, 'd'), (pp, 'p')):
        urls = pg.evaluate(f"JSON.stringify(RTC.{sd}.pc.getConfiguration().iceServers.map(x => x.urls))")
        assert 'turn:127.0.0.1:3478' in urls, (sd, urls)
    rrow = [r for r in mock.DB[WS]['rtc'] if r.get('answer')][-1]
    off, ans = json.loads(rrow['offer']), json.loads(rrow['answer'])
    assert off['net']['host'] >= 1 and ans['net']['host'] >= 1 and 'Mozilla' in off['dev'], (off['net'], ans['net'])
    print('rede oferta', off['net'], 'resposta', ans['net'], 'tamanho', len(rrow['offer']), len(rrow['answer']))
    big = pp.evaluate(r"""(() => { const l = packDesc({ type: 'offer', sdp: 'v=0\r\n' + 'a=candidate:1 1 tcp 1 10.0.0.1 9 typ host tcptype active\r\n'.repeat(300) + 'a=candidate:2 1 udp 1 10.0.0.1 5000 typ host\r\n' }); return [l.sdp.includes(' tcp '), l.sdp.includes(' udp '), l.sdp.length]; })()""")
    assert big[0] is False and big[1] is True and big[2] < 200, big
    # médico recarrega a página no meio da chamada: volta para a chamada com 1 toque e reconecta
    pd.reload(); pd.wait_for_timeout(1500)
    assert pd.locator('.call.inc [data-a="d-join"]').count() == 1, ('não voltou para a chamada', pd.inner_text('#stage')[:300])
    pd.click('.call.inc [data-a="d-join"]')
    assert con(pd, 'd') and con(pp, 'p'), 'não reconectou depois do médico recarregar'
    print('reconectou após o médico recarregar')
    # paciente recarrega: volta para a tela da chamada e o médico manda nova oferta sozinho
    pp.reload(); pp.wait_for_timeout(1500)
    assert pp.evaluate("ui.p.s") == 'call', pp.evaluate("ui.p.s")
    assert con(pp, 'p') and con(pd, 'd'), 'não reconectou depois do paciente recarregar'
    print('reconectou após o paciente recarregar')
    # vídeo sobrevive a novas renderizações (receita emitida no meio da chamada)
    pd.click('[data-a="d-sheet"][data-v="receita"]'); pd.wait_for_timeout(150)
    pd.fill('#rx-q','dipirona'); pd.click('[data-a="rx-drug"][data-v="dipirona"]'); pd.wait_for_timeout(150); pd.click('[data-a="rx-add"]'); pd.wait_for_timeout(150)
    pd.click('[data-a="d-issue"][data-v="receita"]'); pd.wait_for_timeout(2500)
    assert pp.evaluate("(()=>{const v=document.getElementById('rv-p');return !!(v&&!v.paused&&v.videoWidth>0)})()"), 'vídeo do paciente parou após renderizar'
    pp.click('[data-a="ctl"][data-v="mic"]'); pp.wait_for_timeout(150)
    assert pp.evaluate("MEDIA.p.getAudioTracks().every(t=>!t.enabled)"), 'mudo não funcionou'
    rt = mock.DB[WS]['rtc'][-1]; assert rt['offer'] and rt['answer'], 'sinalização não gravou'
    print('tamanho oferta/resposta', len(rt['offer']), len(rt['answer']))
    pd.click('[data-a="d-end"]'); pd.wait_for_timeout(2500); shot(pp, '12summary')
    assert 'Consulta finalizada' in pp.inner_text('#stage')
    assert pp.evaluate("!RTC.p && !MEDIA.p") and pd.evaluate("!RTC.d && !MEDIA.d"), 'câmera continuou ligada'
    # sessão do médico: sair derruba; entrar de novo com e-mail e senha; o dono remove o acesso e ele cai para o login
    sess_antiga = pd.evaluate('AUTH.session')
    n_antes = len(errs)
    pd.evaluate("ui.d.s='home'; ui.d.callId=null; render()"); pd.locator('[data-a="logout"]:visible').first.click(); pd.wait_for_timeout(600)
    assert 'Entrar no MedUp' in pd.inner_text('#stage') and pd.evaluate('AUTH') is None, 'não saiu'
    pd.fill('#li-email', 'dra.teste@exemplo.com'); pd.fill('#li-pass', 'errada-123'); pd.click('[data-a="li-go"]'); pd.wait_for_timeout(600)
    assert 'incorretos' in pd.inner_text('#stage'), pd.inner_text('#stage')[:200]
    pd.fill('#li-pass', 'senha-forte-1'); pd.click('[data-a="li-go"]'); pd.wait_for_timeout(1500)
    assert pd.evaluate('!!AUTH && AUTH.session !== ' + json.dumps(sess_antiga)), 'não entrou de novo'
    mid = pd.evaluate('AUTH.member')
    pp.evaluate("ui.role='a'; ui.a.tab='medicos'; render()"); pp.wait_for_timeout(300)
    assert 'Dra. Teste Convite' in pp.inner_text('#stage'), 'dono não vê o acesso'
    pp.on('dialog', lambda dlg: dlg.accept())
    pp.click(f'[data-a="a-member-rm"][data-id="{mid}"]'); pp.wait_for_timeout(800)
    pd.evaluate('pull(true)'); pd.wait_for_timeout(1200)
    errs[n_antes:] = [e for e in errs[n_antes:] if 'status of 400' not in e]   # 400 esperado: banco recusa a sessão removida
    assert 'Entrar no MedUp' in pd.inner_text('#stage') and 'removido' in pd.inner_text('#stage'), pd.inner_text('#stage')[:200]
    print('login do médico: sair, senha errada, entrar de novo e acesso removido ok')
    print('scrollW', pp.evaluate('document.documentElement.scrollWidth'), W)
    b.close()
errs[n_antes:] = [e for e in errs[n_antes:] if 'status of 400' not in e]   # sincronizações que já estavam a caminho quando o acesso caiu
bad = [e for e in errs if 'fonts.g' not in e and 'ERR_FAILED' not in e]
print('ERRS', bad[:10])
assert not bad, bad
print('OK cadastro + vídeo')
