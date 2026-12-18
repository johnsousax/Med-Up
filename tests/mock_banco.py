import json, copy, re, os
FIX=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'estado_exemplo.json'),encoding='utf-8'))
COL={'medup_patients':'patients','medup_subscriptions':'subscriptions','medup_payments':'payments','medup_doctors':'doctors','medup_availability_rules':'rules','medup_availability_exceptions':'exceptions','medup_shifts':'shifts','medup_appointments':'appointments','medup_queue':'queue','medup_documents':'documents','medup_home_visits':'visits','medup_medications':'medications','medup_dose_logs':'doses','medup_health_logs':'health','medup_ai_messages':'ai','medup_videos':'videos','medup_activity':'activity','medup_accounts':'accounts','medup_rtc':'rtc'}
DB={}; LOG=[]
def handle(route):
    req=route.request; fn=req.url.rsplit('/',1)[1]; a=json.loads(req.post_data or '{}')
    k=a.get('p_key')
    if k not in DB:
        s=copy.deepcopy(FIX); s['rev']=1
        for c in COL.values(): s.setdefault(c,[])
        DB[k]=s
    s=DB[k]
    if fn=='medup_state':
        if a.get('p_rev') is not None and a['p_rev']==s['rev']: body={'rev':s['rev'],'same':True}
        else: body=s
    elif fn=='medup_save':
        t=a['p_table']; r=a['p_row']; LOG.append((t,r))
        if t=='medup_workspaces': s['notif']=r.get('notif')
        elif t not in COL: return route.fulfill(status=400,content_type='application/json',body=json.dumps({'message':'tabela não permitida'}))
        else:
            arr=s[COL[t]]; ex=[x for x in arr if x['id']==r['id']]
            if r.get('deleted_at'):
                s[COL[t]]=[x for x in arr if x['id']!=r['id']]
            elif ex: ex[0].update(r)
            else:
                n=dict(r); import datetime; agora=datetime.datetime.now(datetime.timezone.utc).isoformat()
                for c in ('created_at','issued_at','logged_at','started_at','paid_at'): n.setdefault(c,agora)
                arr.append(n)
        s['rev']+=1; body={'ok':True}
    else: body={}
    route.fulfill(status=200,content_type='application/json',body=json.dumps(body))

# rota /api/turn da Vercel simulada (o servidor local de teste só serve arquivos estáticos)
TURN_FAKE = [{'urls': 'turn:127.0.0.1:3478', 'username': 'teste', 'credential': 'teste'}]
def api_turn(route):
    route.fulfill(status=200, content_type='application/json', body=json.dumps(TURN_FAKE))
