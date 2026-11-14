'use client';
import data from '../../content/data.json';
import { ArrowUpRight, ArrowRight, Check } from 'lucide-react';
export const course:any=data;
export function RefLinks({ids}:{ids:string[]}){return <div className="refs" aria-label="知识来源">{ids.map(id=>{const s=course.sources.find((s:any)=>s.id===id);return s?<a key={id} href={s.url} target="_blank" rel="noreferrer" title={s.title}>{s.title.replace(/^OpenAI · |^Anthropic · |^LangGraph · |^Agents SDK · /,'')}<ArrowUpRight size={12}/></a>:null;})}</div>;}
export function PageHeading({label,title,lead,action}:{label:string,title:string,lead:string,action?:React.ReactNode}){return <div className="page-heading"><div><p className="eyebrow">{label}</p><h1>{title}</h1><p className="page-lead">{lead}</p></div>{action}</div>;}
export function LinkButton({href,children,secondary=false}:{href:string,children:React.ReactNode,secondary?:boolean}){return <a className={'button '+(secondary?'secondary':'primary')} href={href}>{children}<ArrowRight size={16}/></a>;}
export function ProgressBar({value,label}:{value:number,label:string}){return <div className="progress-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span style={{width:value+'%'}}/></div>;}
export function Checked({checked,children,onChange,disabled=false}:{checked:boolean,children:React.ReactNode,onChange:()=>void,disabled?:boolean}){return <label className={'check-row '+(checked?'is-checked':'')}><input type="checkbox" checked={checked} onChange={onChange} disabled={disabled}/><span className="custom-check">{checked&&<Check size={13}/>}</span><span>{children}</span></label>;}
export function downloadFile(name:string,text:string,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
