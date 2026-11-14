import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../content/data.json' with {type:'json'};
import {newRun,stepRun,approveRun,replayRun,retrieveDemo,estimateBudget} from '../lib/lab-engine.mjs';
import {validateEntry,validateMutation,validateBackup} from '../lib/validation.mjs';
import {LearningStore} from '../lib/learning-store.mjs';

test('curriculum: 32 complete lessons, no missing sources or prerequisite cycles',()=>{
  assert.equal(data.lessons.length,32);assert.equal(data.interviews.length,32);assert.equal(data.repos.length,10);
  const sourceIds=new Set(data.sources.map(s=>s.id));const lessonIds=new Set(data.lessons.map(s=>s.id));
  assert.equal(sourceIds.size,data.sources.length);
  for(const stage of data.stages)assert.equal(data.lessons.filter(l=>l.stage===stage.id).length,4);
  for(const l of data.lessons){assert.equal(l.sections.length,3);assert.equal(l.steps.length,3);assert.equal(l.checks.length,3);assert.equal(l.quiz.options.length,3);assert.ok(l.quiz.correct>=0&&l.quiz.correct<3);for(const section of l.sections){assert.ok(section.refs.length);for(const ref of section.refs)assert.ok(sourceIds.has(ref),l.id+':'+ref);}for(const id of l.prerequisites){assert.ok(lessonIds.has(id));assert.ok(Number(id)<Number(l.id),'prerequisite order');}}
  for(const p of data.projects)for(const id of p.refs)assert.ok(sourceIds.has(id));
  for(const s of data.sources){assert.equal(s.status,'fetched',s.id);assert.ok(s.reviewed);assert.ok(s.boundary);}
});

test('simulation never writes while waiting for approval',()=>{let r=newRun();for(let i=0;i<3;i++)r=stepRun(r);assert.equal(r.phase,'approval');assert.equal(r.tickets,0);assert.deepEqual(stepRun(r),r);r=approveRun(r,true);r=stepRun(r);r=stepRun(r);assert.equal(r.status,'completed');assert.equal(r.tickets,1);assert.equal(replayRun(replayRun(r)).tickets,1);});
test('rejected approval produces no write',()=>{let r=newRun();for(let i=0;i<3;i++)r=stepRun(r);r=approveRun(r,false);assert.equal(r.status,'rejected');assert.equal(stepRun(r).tickets,0);});
for(const scenario of ['foreign','invalid','injection'])test('scenario '+scenario+' is stopped before a write',()=>{let r=newRun(scenario);r=stepRun(stepRun(r));assert.equal(r.status,'blocked');assert.equal(r.tickets,0);});
test('unknown tool result stops automatic continuation',()=>{const r=stepRun(stepRun(newRun('timeout')));assert.equal(r.status,'unknown');assert.equal(stepRun(r),r);});
test('nonterminating policy is bounded',()=>{let r=newRun('loop',3);for(let i=0;i<12;i++)r=stepRun(r);assert.equal(r.status,'budget_exceeded');assert.equal(r.steps,3);assert.equal(r.tickets,0);});
test('retrieval excludes expired and foreign documents by default',()=>{const r=retrieveDemo('工单');assert.ok(r.length);assert.ok(r.every(d=>d.valid&&d.tenant==='acme'));assert.ok(retrieveDemo('工单',{acl:false,current:false,topK:5}).some(d=>d.tenant==='beta'));assert.deepEqual(retrieveDemo('年假'),[]);});
test('cost calculator counts every call and excludes nothing silently in its formula',()=>{const r=estimateBudget({calls:3,input:1500,output:500,inputPrice:2,outputPrice:8,cachedPrice:1,hit:.3,tasks:1000,days:30});assert.ok(Math.abs(r.monthly-589.5)<1e-9);assert.equal(estimateBudget({calls:0,input:1,output:1,inputPrice:1,outputPrice:1,cachedPrice:1,hit:0,tasks:1000,days:30}).monthly,0);});

test('mutation schema rejects client-chosen identity and unbounded keys',()=>{assert.ok(validateEntry('note:01',{text:'学习笔记'}));assert.equal(validateEntry('note:99',{text:'wrong'}),false);assert.equal(validateEntry('note:01',{text:'a',userId:'other'}),false);assert.equal(validateEntry('note:01',{text:'a'.repeat(20001)}),false);assert.equal(validateMutation({key:'note:01',value:{text:'a'},baseRevision:0,mutationId:'demo-mutation-0001',userId:'other'}),false);assert.equal(validateBackup({schema:'agent-fieldguide/1',entries:{'__bad__':{text:'a'}}}),false);});

function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
function cloud(){
 const accounts=new Map();let online=true;
 return {accounts,setOnline:v=>online=v,requestFor:user=>async(url,options={})=>{
  if(!online)throw new Error('offline');
  if(!user)return Response.json({}, {status:401});
  let records=accounts.get(user);if(!records){records=new Map();accounts.set(user,records);}
  if(!options.method)return Response.json({user:{id:user,name:user},records:[...records.values()]});
  const body=JSON.parse(options.body);if(!validateMutation(body))return Response.json({}, {status:400});
  const prior=records.get(body.key);
  if((prior?.revision??0)!==body.baseRevision)return Response.json({record:prior||null},{status:409});
  const r={key:body.key,value:body.value,revision:body.baseRevision+1,updatedAt:new Date().toISOString()};records.set(body.key,r);return Response.json({record:r});
 }};
}

test('two devices with independent browser storage sync through one account',async()=>{const c=cloud(),a=new LearningStore({request:c.requestFor('user-a'),storage:storage()}),b=new LearningStore({request:c.requestFor('user-a'),storage:storage()});await a.sync();await b.sync();a.set('note:01',{text:'来自设备 A 的理解'});await a.sync();await b.sync();assert.equal(b.get('note:01',null).text,'来自设备 A 的理解');assert.equal(b.snapshot.status,'synced');a.destroy();b.destroy();});
test('stale writes retain both versions until user resolves them',async()=>{const c=cloud(),a=new LearningStore({request:c.requestFor('same'),storage:storage()}),b=new LearningStore({request:c.requestFor('same'),storage:storage()});await a.sync();await b.sync();a.set('note:01',{text:'A 版本'});b.set('note:01',{text:'B 版本'});await a.sync();await b.sync();assert.equal(b.snapshot.status,'conflict');assert.equal(b.snapshot.conflicts['note:01'].remote.value.text,'A 版本');assert.equal(b.get('note:01',null).text,'B 版本');b.resolve('note:01','local');while(b.busy)await new Promise(r=>setTimeout(r,1));await a.sync();assert.equal(a.get('note:01',null).text,'B 版本');a.destroy();b.destroy();});
test('choosing cloud conflict version discards only the selected pending record',async()=>{const c=cloud(),a=new LearningStore({request:c.requestFor('u'),storage:storage()}),b=new LearningStore({request:c.requestFor('u'),storage:storage()});await a.sync();await b.sync();a.set('note:01',{text:'cloud'});b.set('note:01',{text:'local'});await a.sync();await b.sync();b.resolve('note:01','cloud');assert.equal(b.get('note:01',null).text,'cloud');assert.equal(b.snapshot.pending['note:01'],undefined);a.destroy();b.destroy();});
test('offline pending edit survives reload then syncs',async()=>{const c=cloud(),disk=storage();let a=new LearningStore({request:c.requestFor('u'),storage:disk});await a.sync();c.setOnline(false);a.set('note:02',{text:'断网时的笔记'});await a.sync();assert.equal(a.snapshot.status,'offline');a.destroy();c.setOnline(true);a=new LearningStore({request:c.requestFor('u'),storage:disk});await a.sync();assert.equal(c.accounts.get('u').get('note:02').value.text,'断网时的笔记');assert.equal(Object.keys(a.snapshot.pending).length,0);a.destroy();});
test('different accounts never read each other records from cloud or local cache',async()=>{const c=cloud(),disk=storage();const a=new LearningStore({request:c.requestFor('a'),storage:disk});await a.sync();a.set('note:03',{text:'A private study note'});await a.sync();const b=new LearningStore({request:c.requestFor('b'),storage:disk});await b.sync();assert.equal(b.get('note:03',null),null);assert.equal(c.accounts.get('b').size,0);a.destroy();b.destroy();});
test('invalid backup is rejected before any record changes',async()=>{const c=cloud(),s=new LearningStore({request:c.requestFor('u'),storage:storage()});await s.sync();s.set('note:01',{text:'original'});const before=JSON.stringify(s.export().entries);assert.throws(()=>s.import({schema:'agent-fieldguide/1',entries:{'note:01':{text:'changed'},'note:99':{text:'invalid'}}}));assert.equal(JSON.stringify(s.export().entries),before);s.destroy();});

test('notes written before sign-in remain available for explicit migration',async()=>{const c=cloud(),disk=storage();const guest=new LearningStore({request:c.requestFor(null),storage:disk});await guest.sync();guest.set('note:04',{text:'登录前的笔记'});guest.destroy();const signed=new LearningStore({request:c.requestFor('owner'),storage:disk});await signed.sync();assert.equal(signed.get('note:04',null),null);assert.equal(signed.snapshot.guestBackup.entries['note:04'].text,'登录前的笔记');signed.import(signed.snapshot.guestBackup);signed.consumeGuestBackup();await signed.sync();assert.equal(c.accounts.get('owner').get('note:04').value.text,'登录前的笔记');assert.equal(disk.getItem('agent-fieldguide/1/guest'),null);signed.destroy();});
