import json, copy, re, os, uuid, hashlib, secrets, datetime
FIX=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'estado_exemplo.json'),encoding='utf-8'))
COL={'medup_patients':'patients','medup_subscriptions':'subscriptions','medup_payments':'payments','medup_doctors':'doctors','medup_availability_rules':'rules','medup_availability_exceptions':'exceptions','medup_shifts':'shifts','medup_appointments':'appointments','medup_queue':'queue','medup_documents':'documents','medup_home_visits':'visits','medup_medications':'medications','medup_dose_logs':'doses','medup_health_logs':'health','medup_ai_messages':'ai','medup_videos':'videos','medup_activity':'activity','medup_accounts':'accounts','medup_rtc':'rtc'}
DONO=list(COL.keys())+['medup_workspaces']
MEDICO=['medup_workspaces','medup_doctors','medup_availability_rules','medup_availability_exceptions','medup_shifts','medup_appointments','medup_queue','medup_rtc','medup_documents','medup_home_visits','medup_activity']
GESTAO=MEDICO+['medup_videos']
DB={}; LOG=[]
WSID={}          # chave do dono -> id público do ambiente
INV={}           # hash do convite -> {key, role, queue, used}
MEMB={}          # id do membro -> {key, name, email, pw, role, fails, removed}
SESS={}          # hash da sessão -> {member, revoked}
h=lambda s: hashlib.sha256((s or '').encode()).hexdigest()
agora=lambda: datetime.datetime.now(datetime.timezone.utc).isoformat()

def _ws(k):
    if k not in DB:
        s=copy.deepcopy(FIX); s['rev']=1
        for c in COL.values(): s.setdefault(c,[])
        DB[k]=s; WSID[k]=str(uuid.uuid4())
    return DB[k]
def _key_by_ws(ws):
    return next((k for k,v in WSID.items() if v==ws), None)
def _payload(k, rev, role='dono'):
    s=_ws(k)
    if rev is not None and rev==s['rev']: return {'rev':s['rev'],'same':True}
    out=dict(s); out['ws']=WSID[k]
    out['members']=[{'id':mid,'name':m['name'],'email':m['email'],'role':m['role']} for mid,m in MEMB.items() if m['key']==k and not m['removed']]
    if role=='medico':
        out.update({'accounts':[],'payments':[],'ai':[],'members':[]})
    return out
def _write(k, t, r, allowed):
    s=_ws(k); LOG.append((t,r))
    if t not in allowed: raise ValueError('tabela não permitida')
    if t=='medup_workspaces': s['notif']=r.get('notif')
    else:
        arr=s[COL[t]]; ex=[x for x in arr if x['id']==r['id']]
        if r.get('deleted_at'): s[COL[t]]=[x for x in arr if x['id']!=r['id']]
        elif ex: ex[0].update(r)
        else:
            n=dict(r)
            for c in ('created_at','issued_at','logged_at','started_at','paid_at'): n.setdefault(c,agora())
            arr.append(n)
    s['rev']+=1
    return {'ok':True}
def _sess_member(tok):
    se=SESS.get(h(tok))
    if not se or se['revoked']: raise ValueError('sessão expirada; entre de novo')
    m=MEMB.get(se['member'])
    if not m or m['removed']: raise ValueError('acesso removido pelo responsável')
    return se['member'], m
def _new_session(mid):
    tok=secrets.token_hex(32); SESS[h(tok)]={'member':mid,'revoked':False}; m=MEMB[mid]
    return {'session':tok,'ws':WSID[m['key']],'role':m['role'],'name':m['name'],'member':mid}

def handle(route):
    req=route.request; fn=req.url.rsplit('/',1)[1]; a=json.loads(req.post_data or '{}')
    try:
        if fn=='medup_state': body=_payload(a.get('p_key'), a.get('p_rev'))
        elif fn=='medup_save': body=_write(a.get('p_key'), a['p_table'], a['p_row'], DONO)
        elif fn=='medup_invite':
            k=a['p_key']; _ws(k); tok=''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(10))
            INV[h(tok)]={'key':k,'role':a.get('p_role','medico'),'queue':a.get('p_queue'),'used':False}
            body={'token':tok,'ws':WSID[k],'expires_in':86400}
        elif fn=='medup_invite_info':
            i=INV.get(h(a.get('p_token')))
            if not i: body={'valid':False,'reason':'convite inválido'}
            else:
                q=next((x for x in DB[i['key']]['queue'] if x['id']==i['queue']), None)
                body={'valid':True,'ws':WSID[i['key']],'role':i['role'],'queue_id':i['queue'],'used':i['used'],'patient':(q['patient_name'].split(' ')[0] if q else '')}
        elif fn=='medup_register':
            i=INV.get(h(a.get('p_token')))
            if not i: raise ValueError('convite inválido ou expirado')
            if i['used']: raise ValueError('este convite já foi usado; entre com seu e-mail e senha')
            if len(a.get('p_pass') or '')<8: raise ValueError('a senha precisa de pelo menos 8 caracteres')
            em=(a.get('p_email') or '').strip().lower()
            if any(m['key']==i['key'] and m['email']==em and not m['removed'] for m in MEMB.values()): raise ValueError('este e-mail já tem acesso; entre com a senha')
            mid=str(uuid.uuid4()); MEMB[mid]={'key':i['key'],'name':a['p_name'].strip(),'email':em,'pw':h(a['p_pass']),'role':i['role'],'fails':0,'removed':False}
            i['used']=True; body=_new_session(mid); body['queue_id']=i['queue']
        elif fn=='medup_login':
            k=None; i=None
            if a.get('p_token'): i=INV.get(h(a['p_token'])); k=i and i['key']
            if not k and a.get('p_ws'): k=_key_by_ws(a['p_ws'])
            em=(a.get('p_email') or '').strip().lower()
            mid=next((x for x,m in MEMB.items() if m['key']==k and m['email']==em and not m['removed']), None)
            if not mid: body={'error':'e-mail ou senha incorretos'}
            elif MEMB[mid]['fails']>=5: body={'error':'muitas tentativas; tente de novo em alguns minutos'}
            elif MEMB[mid]['pw']!=h(a.get('p_pass')): MEMB[mid]['fails']+=1; body={'error':'e-mail ou senha incorretos'}
            else:
                MEMB[mid]['fails']=0
                if i and not i['used']: i['used']=True
                body=_new_session(mid); body['queue_id']=i['queue'] if i else None
        elif fn=='medup_session_state':
            mid,m=_sess_member(a.get('p_session')); body=_payload(m['key'], a.get('p_rev'), m['role'])
            if not body.get('same'): body['me']={'id':mid,'name':m['name'],'role':m['role'],'email':m['email']}
        elif fn=='medup_session_save':
            mid,m=_sess_member(a.get('p_session')); body=_write(m['key'], a['p_table'], a['p_row'], GESTAO if m['role']=='gestao' else MEDICO)
        elif fn=='medup_logout':
            se=SESS.get(h(a.get('p_session')))
            if se: se['revoked']=True
            body={'ok':True}
        elif fn=='medup_member_remove':
            m=MEMB.get(a.get('p_member'))
            if m and m['key']==a.get('p_key'): m['removed']=True; _ws(a['p_key'])['rev']+=1
            body={'ok':True}
        else: body={}
    except ValueError as e:
        return route.fulfill(status=400,content_type='application/json',body=json.dumps({'message':str(e)}))
    route.fulfill(status=200,content_type='application/json',body=json.dumps(body))

# rota /api/turn da Vercel simulada (o servidor local de teste só serve arquivos estáticos)
TURN_FAKE = [{'urls': 'turn:127.0.0.1:3478', 'username': 'teste', 'credential': 'teste'}]
def api_turn(route):
    route.fulfill(status=200, content_type='application/json', body=json.dumps(TURN_FAKE))

# link curto /c/CODIGO: na Vercel vira index.html (rewrite); aqui o teste faz o mesmo
APP_INDEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'index.html')
def rota_curta(route):
    route.fulfill(status=200, content_type='text/html; charset=utf-8', body=open(APP_INDEX, encoding='utf-8').read())
