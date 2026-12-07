'use client';
import {course,RefLinks} from './Shared';

export function UpdateBadge({status,version}:{status:string,version:string}){
 return <div className="update-badges"><span className={'update-status '+(status==='预览版'?'is-preview':'')}>{status}</span><span className="update-version">{version}</span></div>;
}

export function UpdateAudit(){
 return <div className="update-audit"><strong>补充核验 {course.updatedAt} · {course.supplementVerification.passed}/{course.supplementVerification.total} 条新增来源通过检查</strong><p>本期补充 {course.recentUpdates.length} 个课程案例及原创面试追问。每个案例附来源、适用条件和验证范围。</p><a href={course.validationReport} download>验证记录与复现命令</a></div>;
}

export function RecentUpdates(){
 const items=course.recentUpdates as { lesson:string; title:string; label:string }[];
 return <section className="recent-updates" aria-label="最新课程补充"><div className="update-heading"><div><p className="eyebrow">课程补充 · {course.updatedAt}</p><h2>本期新增 {items.length} 个工程案例</h2></div><a href={course.validationReport} download>查看验证范围</a></div><div className="recent-update-grid">{items.map(item=><a key={item.lesson} href={'#/lesson/'+item.lesson}><span>{item.label}</span><strong>{item.title}</strong><small>第 {item.lesson} 课及对应面试追问</small></a>)}</div></section>;
}

export function LessonUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <section id="verified-update" className="verified-update-section" aria-label="验证后的课程补充"><div className="update-heading"><div><p className="eyebrow">VERIFIED UPDATE</p><h2>把版本变化放进业务验收</h2></div><a href={course.validationReport} download>下载验证记录</a></div>{items.map(item=><article className="verified-update" key={item.id}><UpdateBadge status={item.status} version={item.version}/><h3>{item.title}</h3><p className="update-scope"><strong>适用条件：</strong>{item.applies}</p><p className="update-evidence"><strong>{item.date} 验证范围：</strong>{item.evidence} <a href={item.validationReport} download>查看当期记录</a></p>{item.sections.map((section:any)=><section key={section.title} className="update-explanation"><h4>{section.title}</h4><p>{section.body}</p><RefLinks ids={section.refs}/></section>)}<div className="update-exercise"><strong>再自己验证一次</strong><p>{item.exercise}</p></div><nav className="update-related" aria-label="相关课程">相关课程{item.related.map((id:string)=><a href={'#/lesson/'+id} key={id}>第 {id} 课</a>)}</nav></article>)}</section>;
}

export function RelatedUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <aside className="related-updates"><strong>本主题的版本补充 · {course.updatedAt}</strong><div>{items.map(item=><a key={item.lesson + ':' + item.text} href={'#/lesson/'+item.lesson}>{item.text}（第 {item.lesson} 课）</a>)}</div></aside>;
}

export function InterviewUpdates({items}:{items:any[]}){
 if(!items?.length)return null;
 return <section className="interview-updates" aria-label="版本案例延伸题"><p className="eyebrow">VERSION CASE / 原创延伸题</p>{items.map(item=><article key={item.title}><UpdateBadge status={item.status} version={item.version}/><h3>{item.title}</h3><p className="update-scope">{item.applies}</p><details className="answer-reveal"><summary>展开延伸题参考要点</summary><ol>{item.answer.map((answer:string)=><li key={answer}>{answer}</li>)}</ol><p className="followup"><strong>继续追问</strong>{item.followup}</p><h4>检查自己的回答</h4><div className="rubric-tags">{item.rubric.map((text:string)=><span key={text}>{text}</span>)}</div><RefLinks ids={item.refs}/><p className="small muted">原创模拟题。版本依据与本地验证范围见<a href={item.validationReport} download>当期验证记录</a>。</p></details></article>)}</section>;
}
