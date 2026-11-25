'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronRight, Cloud, FileText, FlaskConical, FolderGit2, GitBranch, GraduationCap, House, Menu, Search, ShieldCheck, X, ArrowUpRight, ArrowRight, AlertCircle } from 'lucide-react';
import { course, ProgressBar } from './Shared';
import { useLearning, syncLabels } from './LearningProvider';
import { Dashboard, CourseIndex, LessonView } from './CourseViews';
import { ProjectView, InterviewView, LibraryView, SourcesView, NotesView } from './ResourceViews';
import { LabView } from './LabView';

const nav=[{id:'home',label:'学习总览',icon:House},{id:'learn',label:'路线与课程',icon:BookOpen},{id:'lab',label:'交互实验室',icon:FlaskConical},{id:'projects',label:'项目实战',icon:FolderGit2},{id:'interview',label:'面试练习',icon:GraduationCap},{id:'library',label:'开源书架',icon:GitBranch},{id:'notes',label:'学习笔记',icon:FileText},{id:'sources',label:'来源与核验',icon:ShieldCheck}];
export default function Fieldguide(){
 const {state,store}=useLearning();
 const [route,setRoute]=useState('home'),[menuOpen,setMenuOpen]=useState(false),[search,setSearch]=useState(''),[toast,setToast]=useState('');
 const searchDialog=useRef<HTMLDialogElement>(null),conflictDialog=useRef<HTMLDialogElement>(null),searchInput=useRef<HTMLInputElement>(null);
 const notify=useCallback((text:string)=>setToast(text),[]);
 useEffect(()=>{const change=()=>{setRoute(window.location.hash.replace(/^#\/?/,'')||'home');setMenuOpen(false);window.scrollTo(0,0);};change();window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[]);
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),5000);return()=>clearTimeout(timer);},[toast]);
 useEffect(()=>{
   if(!menuOpen)return;
   const panel=document.getElementById('main-navigation');
   const previous=document.activeElement as HTMLElement|null;
   const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
   (panel?.querySelector('.mobile-nav-close') as HTMLElement|null)?.focus();
   const trap=(e:KeyboardEvent)=>{if(e.key!=='Tab'||!panel)return;const controls=Array.from(panel.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')).filter(el=>el.offsetWidth>0);const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}};
   document.addEventListener('keydown',trap);
   return()=>{document.removeEventListener('keydown',trap);document.body.style.overflow=overflow;previous?.focus({preventScroll:true});};
 },[menuOpen]);
 const openSearch=useCallback(()=>{if(!searchDialog.current?.open)searchDialog.current?.showModal();setTimeout(()=>searchInput.current?.focus(),0);},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}if(e.key==='Escape')setMenuOpen(false);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[openSearch]);
 const [section,detail]=route.split('/');const active=section==='lesson'?'learn':section;
 const mastered=course.lessons.filter((l:any)=>state.values['lesson:'+l.id]?.mastered).length;
 const navTitle=nav.find(n=>n.id===active)?.label||'学习总览';
 const conflicts=Object.entries(state.conflicts);
 const openSync=()=>{if(conflicts.length){if(!conflictDialog.current?.open)conflictDialog.current?.showModal();}else window.location.hash='/notes/sync';};
 const query=search.trim().toLowerCase();
 const candidates=[...course.lessons.map((l:any)=>({kind:'课程',title:l.id+' · '+l.title,text:l.lead+' '+l.sections.map((s:any)=>s.body).join(' ')+' '+(l.supplements||[]).map((u:any)=>u.version+' '+u.title+' '+u.sections.map((s:any)=>s.body).join(' ')).join(' '),href:'#/lesson/'+l.id})),...course.projects.map((p:any)=>({kind:'项目',title:p.title,text:p.description,href:'#/projects/'+p.id})),...course.interviews.map((q:any)=>({kind:'面试',title:q.question,text:q.answer.join(' ')+' '+(q.supplements||[]).map((u:any)=>u.title+' '+u.version+' '+u.answer.join(' ')).join(' '),href:'#/interview/'+q.id})),...course.sources.map((s:any)=>({kind:'来源',title:s.title,text:s.takeaway,href:s.url,external:true}))];
 const results=(query?candidates.filter(c=>(c.title+' '+c.text).toLowerCase().includes(query)):candidates.slice(0,5)).slice(0,20);
 function describe(value:any){if(!value)return '没有记录';if(typeof value.text==='string')return value.text||'空白笔记';if('evidence'in value)return `已阅读：${value.read?'是':'否'}\n自评验收：${value.mastered?'已完成':'未完成'}\n验收项：${value.checks.filter(Boolean).length}/3\n练习证据：${value.evidence||'暂无'}`;if('answer'in value)return `自评等级：${value.rating??'未评'}\n${value.answer}`;return JSON.stringify(value,null,2);}
 return <div className="app-shell">
 <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>跳转到正文</a>
 {menuOpen&&<button className="nav-backdrop" aria-label="收起导航遮罩" onClick={()=>setMenuOpen(false)}/>}
 <aside id="main-navigation" className={'sidebar '+(menuOpen?'mobile-open':'')} aria-label="主导航" role={menuOpen?'dialog':undefined} aria-modal={menuOpen?true:undefined}>
  <a className="brand" href="#/home"><span className="brand-mark"><span/><span/><span/></span><div><strong>Agent 工程手册</strong><span className="mono">BUILD WITH UNDERSTANDING</span></div></a>
  <button className="mobile-nav-close icon-button" aria-label="关闭导航" onClick={()=>setMenuOpen(false)}><X size={20}/></button>
  <p className="nav-group-label">学习工作台</p><nav>{nav.slice(0,6).map(({id,label,icon:Icon})=><a key={id} href={'#/'+id} aria-current={active===id?'page':undefined} className={active===id?'active':''}><Icon size={18}/><span>{label}</span>{id==='learn'&&<small className="mono">32</small>}</a>)}</nav>
  <p className="nav-group-label second-label">知识与记录</p><nav>{nav.slice(6).map(({id,label,icon:Icon})=><a key={id} href={'#/'+id} aria-current={active===id?'page':undefined} className={active===id?'active':''}><Icon size={18}/><span>{label}</span></a>)}</nav>
  <div className="sidebar-bottom"><div className="sidebar-progress"><div className="flex-between"><span>从读懂，到做出来</span><strong className="mono">{mastered}/32</strong></div><ProgressBar value={Math.round(mastered/32*100)} label="已自评验收课程"/><a href="#/learn">继续你的学习路径<ArrowRight size={13}/></a></div><div className="sidebar-edition"><span className="edition-dot"/><div><strong>有出处，也有边界</strong><p>研究版 · {course.updatedAt||course.date}</p></div></div></div>
 </aside>
 <div className="main-shell" inert={menuOpen}><header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label="打开导航" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={()=>setMenuOpen(true)}><Menu size={21}/></button><span className="topbar-workspace">学习工作台</span><ChevronRight size={13}/><strong>{navTitle}</strong></div><div className="topbar-actions"><button className="global-search" aria-label="搜索全站内容" onClick={openSearch}><Search size={16}/><span>搜索课程、概念、来源</span><kbd>⌘ K</kbd></button><button className={'sync-pill '+state.status} onClick={openSync} aria-label={'查看同步状态：'+syncLabels[state.status]}><Cloud size={15}/><span>{syncLabels[state.status]}</span><span className="sync-dot"/></button></div></header>
 {conflicts.length>0&&<div className="sync-warning"><AlertCircle size={16}/><span>{conflicts.length} 条学习记录在其他设备有更新。两份内容都已保留，请选择使用的版本。</span><button onClick={openSync}>查看冲突<ArrowRight size={14}/></button></div>}
 {state.guestBackup&&<div className="sync-warning"><AlertCircle size={16}/><span>发现登录前的本机记录，尚未归入当前账号。</span><a href="#/notes/personal">查看并导入</a></div>}
 {state.storageError&&<div className="sync-warning"><AlertCircle size={16}/><span>浏览器本地存储不可用。请导出记录，并确认云端同步状态。</span><a href="#/notes/sync">去备份</a></div>}
 <main id="main-content" tabIndex={-1} className={'main-content '+(section==='lesson'?'reader-main':'')}>
 {section==='home'?<Dashboard/>:section==='learn'?<CourseIndex stage={detail}/>:section==='lesson'?<LessonView id={detail||'01'} notify={notify}/>:section==='lab'?<LabView tab={detail}/>:section==='projects'?<ProjectView id={detail}/>:section==='interview'?<InterviewView focusId={detail}/>:section==='library'?<LibraryView/>:section==='sources'?<SourcesView/>:section==='notes'?<NotesView tab={detail} notify={notify}/>:<Dashboard/>}
 <footer className="site-footer"><span>Agent 工程手册<span className="footer-divider">/</span>理解机制，用证据交付</span><a href="#/sources">来源核验 {course.date}<ArrowUpRight size={13}/></a></footer>
 </main></div>
 <dialog ref={searchDialog} className="search-dialog" onClick={e=>{if(e.target===e.currentTarget)searchDialog.current?.close();}}><div className="dialog-search-input"><Search size={21}/><input ref={searchInput} value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索 Agent、幂等、引用、MCP…" aria-label="搜索全部内容"/><button className="icon-button" aria-label="关闭搜索" onClick={()=>searchDialog.current?.close()}><X size={19}/></button></div><div className="search-results"><p className="search-results-label">{query?'搜索结果':'从这里开始'}</p>{results.map((r:any,i)=><a key={i} href={r.href} target={r.external?'_blank':undefined} rel={r.external?'noreferrer':undefined} onClick={()=>searchDialog.current?.close()}><span className="search-kind">{r.kind}</span><strong>{r.title}</strong>{r.external?<ArrowUpRight size={16}/>:<ArrowRight size={16}/>}</a>)}{!results.length&&<div className="empty-state">没有匹配结果，试试更短的关键词。</div>}</div><div className="search-footer">Tab 选择结果 · Enter 打开 · Esc 关闭</div></dialog>
 <dialog ref={conflictDialog} className="conflict-dialog"><div className="dialog-title"><h2>选择要保留的学习记录</h2><button className="icon-button" aria-label="稍后处理冲突" onClick={()=>conflictDialog.current?.close()}><X size={20}/></button></div><p className="muted small">系统没有静默覆盖任何一份。可以先复制两边内容，再选择。若另一台设备再次更新，系统会继续检查版本。</p>{conflicts.length?conflicts.map(([key,c]:any)=><section key={key} className="conflict-item"><h3>{key.startsWith('note:')?'课程笔记 ':key.startsWith('lesson:')?'课程进度 ':key.startsWith('interview:')?'面试记录 ':'学习记录 '}{key.split(':')[1]||''}</h3><div className="conflict-columns"><div><strong>当前设备的修改</strong><pre>{describe(state.values[key])}</pre><button className="button secondary" onClick={()=>store.resolve(key,'local')}>保留本机版本并同步</button></div><div><strong>云端版本</strong><pre>{describe(c.remote?.value)}</pre><button className="button primary" onClick={()=>store.resolve(key,'cloud')}>使用云端版本</button></div></div></section>):<div className="empty-state"><CheckCircle2 size={30}/><h3>冲突已处理</h3><button className="button primary" onClick={()=>conflictDialog.current?.close()}>继续学习</button></div>}</dialog>
 {toast&&<div className="toast" role="status"><CheckCircle2 size={17}/><span>{toast}</span><button className="icon-button" aria-label="关闭提示" onClick={()=>setToast('')}><X size={15}/></button></div>}
 </div>;
}
