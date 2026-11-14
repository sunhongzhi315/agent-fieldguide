"""Exercise the actual local D1 route using two independent preview login sessions."""
import http.cookiejar, json, urllib.error, urllib.request, uuid
BASE='http://127.0.0.1:5173'
def client():
    session=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    session.open(BASE+'/signin-with-chatgpt?return_to=/').read()
    return session
def request(session,method='GET',body=None,origin=BASE):
    req=urllib.request.Request(BASE+'/api/state',method=method,headers={'Content-Type':'application/json','Origin':origin},data=json.dumps(body).encode() if body is not None else None)
    try:
        with session.open(req) as r:return r.status,json.loads(r.read())
    except urllib.error.HTTPError as e:
        raw=e.read().decode()
        try:return e.code,json.loads(raw)
        except json.JSONDecodeError:return e.code,{'error':raw}

a,b=client(),client()
code,first=request(a);assert code==200
code,second=request(b);assert code==200 and first['user']['id']==second['user']['id']
original=next((r for r in first['records'] if r['key']=='note:32'),None)
revision=original['revision'] if original else 0
mutation={'key':'note:32','value':{'text':'local API verification A'},'baseRevision':revision,'mutationId':str(uuid.uuid4())}
code,written=request(a,'PUT',mutation);assert code==200,(code,written)
code,seen=request(b);assert code==200 and next(r for r in seen['records'] if r['key']=='note:32')['value']==mutation['value']
stale={**mutation,'value':{'text':'stale client B'},'mutationId':str(uuid.uuid4())}
code,conflict=request(b,'PUT',stale);assert code==409 and conflict['record']['value']==mutation['value']
code,invalid=request(a,'PUT',{**mutation,'userId':'different-user'});assert code==400
code,denied=request(a,'PUT',mutation,origin='https://different.example');assert code==403
anon=urllib.request.build_opener();code,_=request(anon);assert code==401
restore_value=original['value'] if original and original['value'].get('text')!='local API verification A' else {'text':''}
restore={'key':'note:32','value':restore_value,'baseRevision':written['record']['revision'],'mutationId':str(uuid.uuid4())}
code,_=request(a,'PUT',restore);assert code==200
print(json.dumps({'same_account_two_sessions':'passed','D1_write_and_read':'passed','stale_revision_409':'passed','client_identity_rejected':'passed','cross_origin_rejected':'passed','anonymous_401':'passed','test_note_restored':'passed'}))
