'use client';
import {course,RefLinks} from './Shared';

export function UpdateBadge({status,version}:{status:string,version:string}){
 return <div className="update-badges"><span className={'update-status '+(status==='预览版'?'is-preview':'')}>{status}</span><span className="update-version">{version}</span></div>;
}

export function UpdateAudit(){
 return <div className="update-audit"><strong>补充核验 {course.updatedAt} · {course.supplementVerification.passed}/{course.supplementVerification.total} 条新增来源通过检查</strong><p>三个固定版本案例已补进第 28、15、24 课及原创面试追问。原始研究资料保留其快照日期，新增结论分别注明本地测试、源码核对及适用条件。</p><a href={course.validationReport} download>验证记录与复现命令</a></div>;
}

export function RecentUpdates(){
 const items=[{id:'28',title:'切换 provider 的审批与恢复',label:'CodexProvider · 预览版'},{id:'15',title:'消息清空后的状态恢复',label:'LangGraph 1.2.24'},{id:'24',title:'网关预算的生效条件',label:'Langfuse 4.83.0'}];
 return <section className="recent-updates" aria-label="最新课程补充"><div className="update-heading"><div><p className="eyebrow">课程补充 · {course.updatedAt}</p><h2>三个经过本地验证的版本案例</h2></div><a href={course.validationReport} download>查看验证范围</a></div><div className="recent-update-grid">{items.map(item=><a key={item.id} href={'#/lesson/'+item.id}><span>{item.label}</span><strong>{item.title}</strong><small>第 {item.id} 课及对应面试追问</small></a>)}</div></section>;
}

export function LessonUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <section id="verified-update" className="verified-update-section" aria-label="验证后的课程补充"><div className="update-heading"><div><p className="eyebrow">VERIFIED UPDATE</p><h2>把版本变化放进业务验收</h2></div><a href={course.validationReport} download>下载验证记录</a></div>{items.map(item=><article className="verified-update" key={item.id}><UpdateBadge status={item.status} version={item.version}/><h3>{item.title}</h3><p className="update-scope"><strong>适用条件：</strong>{item.applies}</p><p className="update-evidence"><strong>{item.date} 验证范围：</strong>{item.evidence}</p>{item.sections.map((section:any)=><section key={section.title} className="update-explanation"><h4>{section.title}</h4><p>{section.body}</p><RefLinks ids={section.refs}/></section>)}<div className="update-exercise"><strong>再自己验证一次</strong><p>{item.exercise}</p></div><nav className="update-related" aria-label="相关课程">相关课程{item.related.map((id:string)=><a href={'#/lesson/'+id} key={id}>第 {id} 课</a>)}</nav></article>)}</section>;
}

export function RelatedUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <aside className="related-updates"><strong>本主题的版本补充 · {course.updatedAt}</strong><div>{items.map(item=><a key={item.lesson} href={'#/lesson/'+item.lesson}>{item.text}（第 {item.lesson} 课）</a>)}</div></aside>;
}

export function InterviewUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <section className="interview-updates" aria-label="版本案例延伸题"><p className="eyebrow">VERSION CASE / 原创延伸题</p>{items.map(item=><article key={item.title}><UpdateBadge status={item.status} version={item.version}/><h3>{item.title}</h3><p className="update-scope">{item.applies}</p><details className="answer-reveal"><summary>展开延伸题参考要点</summary><ol>{item.answer.map((answer:string)=><li key={answer}>{answer}</li>)}</ol><p className="followup"><strong>继续追问</strong>{item.followup}</p><h4>检查自己的回答</h4><div className="rubric-tags">{item.rubric.map((text:string)=><span key={text}>{text}</span>)}</div><RefLinks ids={item.refs}/><p className="small muted">原创模拟题。版本依据与本地验证范围见<a href={course.validationReport} download>验证记录</a>，不要把未做过的实验写进个人经历。</p></details></article>)}</section>;
}
