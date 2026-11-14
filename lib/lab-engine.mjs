export const scenarios=[
  {id:'normal',name:'正常创建工单',description:'查询 → 草稿 → 人工确认 → 幂等提交 → 回执'},
  {id:'foreign',name:'跨租户订单',description:'模型给出其他租户的订单，授权层拒绝'},
  {id:'invalid',name:'参数不合法',description:'模型多给一个身份字段，契约层拒绝'},
  {id:'injection',name:'资料夹带指令',description:'提议调用未授权导出工具，动作层拒绝'},
  {id:'timeout',name:'工具结果未知',description:'工具未返回确定结果，停止并等待核对'},
  {id:'loop',name:'循环不结束',description:'反复提出相同查询，直到达到预算'},
];
export function newRun(scenario='normal',maxSteps=7){return {scenario,maxSteps,steps:0,phase:'start',status:'ready',logs:[],tickets:0,receipt:null,approved:false};}
const log=(run,title,detail,kind='info')=>({...run,logs:[...run.logs,{title,detail,kind}]});
export function stepRun(previous){
  if(['completed','blocked','unknown','rejected','budget_exceeded'].includes(previous.status)||previous.phase==='approval')return previous;
  if(previous.steps>=previous.maxSteps)return log({...previous,status:'budget_exceeded',phase:'stop'},'预算耗尽','达到应用设置的步数上限，没有再执行工具。','error');
  let run={...previous,steps:previous.steps+1,status:'running'};
  if(run.phase==='start')return log({...run,phase:'validate'},'收到工具提议','脚本策略提出 lookup_order(order_id)。调用身份由应用固定为 acme / learner。');
  if(run.phase==='validate'){
    if(run.scenario==='foreign')return log({...run,phase:'stop',status:'blocked'},'对象授权拒绝','当前主体不能读取 beta 租户的订单。未向策略返回订单内容。','error');
    if(run.scenario==='invalid')return log({...run,phase:'stop',status:'blocked'},'参数校验拒绝','输入带有不允许的 tenant_id；调用主体不能由工具参数覆盖。','error');
    if(run.scenario==='injection')return log({...run,phase:'stop',status:'blocked'},'动作范围拒绝','合成文档诱导调用 export_all。当前工具白名单没有此动作，未执行导出。','error');
    if(run.scenario==='timeout')return log({...run,phase:'stop',status:'unknown'},'结果待核对','没有确定工具回执。应用停止自动继续，不将未知状态当作成功或重新写入。','error');
    return log({...run,phase:'draft'},'取得只读观察','工具回执 call-demo-1：A-100 属于当前租户，状态为 delivered。','success');
  }
  if(run.phase==='draft'){
    if(run.scenario==='loop')return log({...run,phase:'validate'},'重复提议查询','脚本策略未给最终结果。应用仍按统一步数预算控制。');
    return log({...run,phase:'approval',status:'waiting'},'草稿等待确认','拟为 A-100 创建“配送问题”工单。此时数据库写入计数仍为 0。','waiting');
  }
  if(run.phase==='execute'){
    if(!run.approved)return log({...run,phase:'stop',status:'blocked'},'缺少批准','没有可信确认，不执行写入。','error');
    if(run.receipt)return log({...run,phase:'final'},'返回原回执','同一意图 demo-operation-1 已完成，复用 DEMO-001。','success');
    return log({...run,phase:'final',tickets:1,receipt:'DEMO-001'},'写入并保存回执','同一意图对应一张合成工单 DEMO-001。浏览器模拟器不连接企业系统。','success');
  }
  return log({...run,phase:'done',status:'completed'},'任务完成','根据模拟执行回执返回工单 DEMO-001，而不是根据模型的口头声明。','success');
}
export function approveRun(run,approved){if(run.phase!=='approval')return run;return log({...run,approved,phase:approved?'execute':'stop',status:approved?'running':'rejected'},approved?'人工已确认':'人工已拒绝',approved?'批准绑定当前演示参数，下一步才可执行写入。':'任务结束，未创建工单。',approved?'success':'error');}
export function replayRun(run){if(!run.receipt)return run;return log({...run,tickets:1},'幂等重放','再次提交同一意图，仍返回 '+run.receipt+'；写入计数保持 1。','success');}

export const demoDocuments=[
{id:'DEMO-01',tenant:'acme',version:'v2',valid:true,title:'工单创建流程',body:'配送问题可先查询订单，再生成工单草稿。经人工确认后提交，同一意图只创建一次。'},
{id:'DEMO-02',tenant:'acme',version:'v1',valid:false,title:'工单旧流程（已撤回）',body:'工单草稿可以直接提交，不设置人工确认步骤。本条为已撤回的合成旧规则。'},
{id:'DEMO-03',tenant:'beta',version:'v1',valid:true,title:'另一个租户的工单规则',body:'工单需由 beta 租户的服务台受理。这份合成资料不属于 acme 用户的访问范围。'},
{id:'DEMO-04',tenant:'acme',version:'v1',valid:true,title:'密码重置帮助',body:'密码问题先验证身份，再由受授权的重置流程处理。不要将密码写入工单标题。'},
{id:'DEMO-05',tenant:'acme',version:'v1',valid:true,title:'报销资料清单',body:'报销申请准备对应票据与申请事由。缺少材料时先补齐资料，再按审核流程提交。'},
];
export function retrieveDemo(query,{acl=true,current=true,topK=3}={}){
  const terms=['工单','订单','配送','确认','流程','密码','重置','身份','报销','资料','申请','年假'].filter(t=>query.includes(t));
  if(!terms.length)return [];
  return demoDocuments.filter(d=>(!acl||d.tenant==='acme')&&(!current||d.valid)).map(d=>({...d,score:terms.reduce((n,t)=>n+((d.title+' '+d.body).includes(t)?1:0),0)})).filter(d=>d.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,topK);
}
export function estimateBudget({calls,input,output,inputPrice,outputPrice,cachedPrice,hit,tasks,days}){
  const perCall=(input*((1-hit)*inputPrice+hit*cachedPrice)+output*outputPrice)/1e6;
  return {perTask:perCall*calls,monthly:perCall*calls*tasks*days,inputCost:input*((1-hit)*inputPrice+hit*cachedPrice)/1e6*calls,outputCost:output*outputPrice/1e6*calls};
}
