import fs from 'node:fs';
import path from 'node:path';
import { lessons, stages } from '../content/lessons.mjs';
import { interviews } from '../content/interviews.mjs';
import { projects } from '../content/projects.mjs';
import { sourceNotes, repoGuides } from '../content/resources.mjs';

const parent=path.resolve('..');
if(fs.existsSync(path.join(parent,'research/source-audit.json'))) {
  fs.mkdirSync('research',{recursive:true});
  for(const name of ['source-audit.json','sources-seed.json','repositories.json','LEARNING_NOTES.md','RESEARCH_LOG.md','PRODUCT_DESIGN.md']) fs.copyFileSync(path.join(parent,'research',name),path.join('research',name));
  fs.mkdirSync('examples/offline',{recursive:true});
  for(const name of ['agent_runtime.py','test_agent_runtime.py']) fs.copyFileSync(path.join(parent,'examples',name),path.join('examples/offline',name));
}
const audit=JSON.parse(fs.readFileSync('research/source-audit.json','utf8'));
const repoAudit=JSON.parse(fs.readFileSync('research/repositories.json','utf8'));
const sources=audit.map(row=>{
  if(!sourceNotes[row.id])throw new Error('Missing review '+row.id);
  return {...row,reviewed:true,reviewedAt:'2026-11-12',takeaway:sourceNotes[row.id][0],boundary:sourceNotes[row.id][1]};
});
const repos=repoGuides.map(guide=>{
  const snapshot=repoAudit.find(x=>x.repo===guide.repo);
  if(!snapshot?.commit)throw new Error('Missing repository snapshot '+guide.repo);
  sources.push({id:guide.id,title:guide.repo,url:snapshot.url,kind:'开源仓库',topic:guide.category,checkedAt:snapshot.checkedAt,httpStatus:200,status:'fetched',reviewed:true,reviewedAt:'2026-11-12',takeaway:guide.why,boundary:guide.limit});
  return {...snapshot,...guide};
});
fs.writeFileSync('research/source-audit.json',JSON.stringify(sources.filter(s=>s.kind!=='开源仓库'),null,2));
if(fs.existsSync(path.join(parent,'research/source-audit.json')))fs.copyFileSync('research/source-audit.json',path.join(parent,'research/source-audit.json'));
lessons.sort((a,b)=>a.id.localeCompare(b.id));
const ids=new Set(sources.map(x=>x.id));
for(const lesson of lessons)for(const ref of lesson.refs)if(!ids.has(ref))throw new Error('Unknown source '+ref+' in '+lesson.id);
for(const item of interviews){const lesson=lessons.find(x=>x.id===item.lesson);item.stage=lesson.stage;item.refs=lesson.refs;}
const verification=fs.existsSync('research/source-check-report.json')?JSON.parse(fs.readFileSync('research/source-check-report.json','utf8')):null;
const data={date:'2026-11-12',verification:verification?{total:verification.total,passed:verification.passed,failed:verification.failed,checkedAt:verification.checkedAt}:null,stages,lessons,interviews,projects,sources,repos,notes:fs.readFileSync('research/LEARNING_NOTES.md','utf8')};
fs.writeFileSync('content/data.json',JSON.stringify(data,null,2));
fs.mkdirSync('public/downloads',{recursive:true});
for(const name of ['LEARNING_NOTES.md','RESEARCH_LOG.md','PRODUCT_DESIGN.md','source-audit.json','repositories.json'])fs.copyFileSync(path.join('research',name),path.join('public/downloads',name));
for(const name of ['agent_runtime.py','test_agent_runtime.py'])fs.copyFileSync(path.join('examples/offline',name),path.join('public/downloads',name));
fs.writeFileSync('public/downloads/课程与来源.json',JSON.stringify(data,null,2));
console.log(JSON.stringify({lessons:lessons.length,stages:stages.length,interviews:interviews.length,projects:projects.length,sources:sources.length,repos:repos.length}));
