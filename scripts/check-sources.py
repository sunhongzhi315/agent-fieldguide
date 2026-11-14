"""Check every authored external source and repository reading link after building content."""
import concurrent.futures, hashlib, html, json, pathlib, re, subprocess, sys
from datetime import datetime
from zoneinfo import ZoneInfo

root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((root/'content/data.json').read_text())
targets={}
def add(url,label):
    targets.setdefault(url,[]).append(label)
for source in data['sources']:add(source['url'],source['id'])
for repo in data['repos']:
    add(repo['url']+'/tree/'+repo['commit'],repo['id']+':snapshot')
    for file in repo['files']:add(file['url'],repo['id']+':'+file['path'])
    for path in repo['read']:
        file=next((f for f in repo['files'] if f['path']==path),None)
        add(file['url'] if file else repo['url']+('/tree/' if path.endswith('/') else '/blob/')+repo['commit']+'/'+path,repo['id']+':reading:'+path)
add('https://learn.chatgpt.com/docs/sites/publishing-and-sharing','site-access-guide')
prior_path=root/'public/downloads/source-check-report.json'
prior=json.loads(prior_path.read_text()) if '--failed-only' in sys.argv and prior_path.exists() else None
prior_rows={r['url']:r for r in prior['records']} if prior else {}

def check(item):
    url,labels=item
    row={'url':url,'usedBy':labels}
    try:
        result=subprocess.run(['/usr/bin/curl','-sS','-L','--http1.1','--connect-timeout','10','--max-time','30','--retry','3','--retry-all-errors','--retry-delay','1','-A','AgentFieldguide-SourceAudit/1.0','-w','\n%{http_code}\n%{url_effective}\n%{content_type}',url],capture_output=True,text=True,check=True)
        body,status,final,content_type=result.stdout.rsplit('\n',3)
        match=re.search(r'<title[^>]*>(.*?)</title>',body,re.I|re.S)
        title=html.unescape(match.group(1)).strip() if match else ''
        row.update(httpStatus=int(status),finalUrl=final,title=title,contentType=content_type,bytes=len(body.encode()),sha256=hashlib.sha256(body.encode()).hexdigest())
        row['ok']=200<=int(status)<300 and len(body)>300 and not re.search(r'^(404|page not found|sign in to github)',title,re.I)
    except Exception as error:
        row.update(ok=False,error=str(error))
    return row

selected=[(url,labels) for url,labels in targets.items() if not prior_rows.get(url,{}).get('ok')]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    refreshed=list(pool.map(check,selected))
for row in refreshed:
    previous=prior_rows.get(row['url'])
    if previous and not previous['ok']:row['earlierAttempt']={k:previous.get(k) for k in ['httpStatus','ok','error']}
    prior_rows[row['url']]=row
records=[prior_rows[url] for url in targets]
failed=[r for r in records if not r['ok']]
report={'checkedAt':datetime.now(ZoneInfo('Asia/Shanghai')).isoformat(timespec='seconds'),'method':'GET with redirects and TLS verification; body size/title checks; source support and scope reviewed in source registry, not inferred from status code.','total':len(records),'passed':len(records)-len(failed),'failed':len(failed),'records':records}
out=root/'public/downloads/source-check-report.json'
out.write_text(json.dumps(report,ensure_ascii=False,indent=2))
(root/'research/source-check-report.json').write_text(out.read_text())
print(json.dumps({k:report[k] for k in ['checkedAt','total','passed','failed']},ensure_ascii=False))
for row in failed:print(json.dumps(row,ensure_ascii=False))
raise SystemExit(1 if failed else 0)
