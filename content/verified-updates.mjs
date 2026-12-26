import { updateDate as december7, updates as december7Updates } from './updates-2026-12-07.mjs';
import { updateDate as december10, updates as december10Updates } from './updates-2026-12-10.mjs';
import { updateDate as december14, updates as december14Updates } from './updates-2026-12-14.mjs';
import { updateDate as december17, updates as december17Updates } from './updates-2026-12-17.mjs';
import { updateDate as december20, updates as december20Updates } from './updates-2026-12-20.mjs';
import { updateDate as december23, updates as december23Updates } from './updates-2026-12-23.mjs';
import { updateDate, updates } from './updates-2026-12-26.mjs';

export { updateDate };
export const validationReport = '/downloads/validation-' + updateDate + '.md';
const previousDate = '2026-11-25';
const previousReport = '/downloads/validation-' + previousDate + '.md';

const sdkRefs=['codex-preview-release','codex-preview-contract','codex-preview-source'];
const graphRefs=['graph-reset-release','graph-reset-fix','graph-reset-tests'];
const budgetRefs=['gateway-budget-release','gateway-budget-runtime','gateway-budget-defaults','gateway-budget-mutations','gateway-budget-modes','gateway-budget-ui','gateway-budget-window','gateway-budget-deploy'];

const provider={
 id:'codex-provider',title:'切换模型后端，也要核对执行与恢复合同',date:previousDate,validationReport:previousReport,
 version:'Agents SDK v1.0.0-alpha.1',status:'预览版',
 applies:'仅限发行提交 87e8f533 的 CodexProvider 合同。它是可选预览能力，不能写成稳定版 1.0 或默认迁移建议。',
 evidence:'本地 82 项定向测试通过；校验 SHA-256 后安装原生 wheel，官方集成验证也通过。后者使用真实 Runner/Codex Core 和本地模拟模型服务，覆盖 SDK 工具审批恢复、流式输出、取消及 provider 复用，未测试真实模型质量或账号额度。',
 sections:[
  {title:'先列出谁执行工具、谁处理审批',body:'Runner 负责 SDK 函数工具、handoff、SDK 审批及输出校验；Codex Core 负责模型连接和原生工作区工具。原生审批与 SDK 工具审批不是同一路径：此预览版遇到原生审批请求会结束模型调用，不能由 Runner 的 SDK 审批界面直接回答。选择 provider 也不代表所有 Python 回调自动进入原生沙箱。',refs:['codex-preview-contract','codex-preview-source']},
  {title:'同一 Agent 不保证能力完全相同',body:'model_provider 接管模型名或默认模型的选择；Agent 上显式传入的模型对象不会仅因这个参数被替换。托管工具、服务端 response ID 和部分模型参数不具备相同合同。先用能力清单核对工具、参数、事件与历史，再决定是否切换。',refs:['codex-preview-contract']},
  {title:'失败后先查副作用，再决定重试',body:'原生工具可能在响应失败前已改变工作区，取消和输出 guardrail 不会回滚这些动作；该实现把自动重放安全性标为 unsafe。应用仍需核对真实回执、工作区状态与业务幂等。每次模型调用使用新临时原生线程，跨调用历史由 SDK session 或应用保存。',refs:['codex-preview-contract','codex-preview-source']},
  {title:'不要跨预览版复用检查点',body:'发行说明要求先在 v0.24.0-alpha.8 环境完成未结束的原生运行与审批。旧 SessionState 与 Runner 的 RunState 格式不同，alpha.1 应建立新的 SDK session。此迁移提示经发行说明核实；本课程没有执行真实业务检查点迁移，也没有核验认证方式对应的配额和计费。',refs:['codex-preview-release']},
 ],
 exercise:'用同一只读工具比较默认 provider 与预览 provider，保留实际执行器、审批路线、参数拒绝和状态回执。无模型环境时可先运行仓库中的定向合同测试，不能把模拟结果写成真实模型效果。',
 related:['05','07','08','16','19'],refs:sdkRefs,
};

const reset={
 id:'message-reset',title:'消息清空后，批处理与恢复重放也要成立',date:previousDate,validationReport:previousReport,
 version:'LangGraph 1.2.24',status:'已发布修复',
 applies:'针对实验性 _messages_delta_reducer / DeltaChannel 路径。不是所有 LangGraph 消息通道的通用缺陷，也不代表历史数据已被删除。',
 evidence:'本地在真实安装的 1.2.23 与 1.2.24 上运行相同四个用例：旧版全部重现问题，新版全部通过。使用合成消息及本地序列化快照，未连接生产持久化器或模型。',
 sections:[
  {title:'先定义清空标记的顺序语义',body:'1.2.24 的实验性 reducer 处理 REMOVE_ALL_MESSAGES 时，丢弃最后一个清空标记之前的旧消息和本批次写入，保留标记之后的消息。用 old → dropped → RESET → kept 验证，当前结果应只剩 kept；分批归并也应得到相同结果。',refs:['graph-reset-release','graph-reset-fix','graph-reset-tests']},
  {title:'恢复必须使用同一条状态合同',body:'DeltaChannel.from_checkpoint(None) 在这个版本按空通道恢复，随后可重放消息；旧版在该路径可能把 None 传给 reducer 而报 TypeError。验收至少覆盖直接执行、分批执行、序列化快照重放和空检查点，不能只看前端列表变空。实验性 reducer 仍不等于完整 add_messages 行为。',refs:['graph-reset-fix','graph-reset-tests']},
  {title:'当前上下文与历史副本分别处理',body:'本地测试中，重放后的当前集合只剩 kept，先前保存的合成快照仍能读取 old。这说明当前状态重置没有自动删除那份历史副本；真实系统还需分别验证 checkpointer 历史、store、缓存、日志和模型服务的保留策略。这里不声称已完成数据删除或生产恢复验收。',refs:['graph-reset-fix','durable','memory']},
 ],
 exercise:'运行两个版本的同一组测试，提交版本、预期、实际输出和检查点样本；再用自己的持久化器增加进程退出后恢复的验证。不要用不可信输入反序列化测试中的本地 pickle 样本。',
 related:['13','14','16','31'],refs:[...graphRefs,'durable','memory'],
};

const budget={
 id:'gateway-budget',title:'预算写了多少，还要看它何时、对谁生效',date:previousDate,validationReport:previousReport,
 version:'Langfuse v4.83.0',status:'固定版本案例',
 applies:'该标签的 AI Gateway 实现。网关周期预算不替代任务总预算或账单核对；Cloud、自托管及页面开关必须分别判断。',
 evidence:'本地 11 项 TypeScript 函数用例及 7 项 Rust 预算单元测试通过。TS 环境配置和 Decimal 为测试替身，Rust 包含计数服务熔断测试；没有运行完整网关/数据库部署，也没有测量真实并发超额量或账单。',
 sections:[
  {title:'默认额度是兜底规则，未必是强制上限',body:'key 或用户没有自身预算时才使用相应的默认预算；只要存在自身预算，就完全替代同范围默认值，即使周期不同。用户周期预算与 key 周期预算可同时约束请求。需要限制个人总量时，应核对管理员控制的用户范围、身份归属及 service key 条件，不能只在界面设置一个 key 默认值。',refs:['gateway-budget-defaults','gateway-budget-deploy']},
  {title:'日预算要写清时间窗口和计数起点',body:'日、周、月窗口按 UTC 日历边界，周从周一开始，TOTAL 不按周期重置。北京时间业务日不能直接等同 daily。计数从预算创建时开始；只改金额与修改周期、删除后重建的含义不同。默认规则与自身规则切换也不能假定旧计数会自动合并。',refs:['gateway-budget-window','gateway-budget-mutations']},
  {title:'请求前检查、响应后计费，仍可能并发超额',body:'这个标签在转发前读取累计计数，响应后异步记账，没有为在途请求预留预计成本。源码明确允许并发请求超出额度；超出多少仍需用自己的并发和定价测量。缺 usage、缺价格及计数服务不可用的分支也要单独验证，预算计数不是最终账单。',refs:['gateway-budget-runtime']},
  {title:'记录模式与发布条件会改变可用性',body:'自托管实际处于 NONE ingestion 时，resolve 不发送预算限制；Cloud 将保存的 NONE 映射为 USAGE，不能套用自托管结论。该标签的 Budgets 页面仅对 DEV / STAGING 开放；页面是否出现与执行层是否支持不是一回事。引入 user scope 时还应按维护者要求先部署 gateway 和 worker，再部署 web，避免旧消费者拒绝 resolve 响应。',refs:['gateway-budget-modes','gateway-budget-ui','gateway-budget-deploy']},
 ],
 exercise:'用合成 usage 验证同用户多 key、自身预算覆盖默认值、UTC 边界和有效记录模式；接入真实网关后，再增加 Redis 故障、缺 usage 与并发近额度测试。若业务需要预授权式硬约束，应另外验证预留、结算、释放和对账。',
 related:['18','20','23','28','31'],refs:budgetRefs,
};

export const lessonSupplements={'28':[provider],'15':[reset],'24':[budget]};
export const relatedUpdateLinks={
 '05':[{lesson:'28',text:'CodexProvider 预览版：SDK 与原生工具执行器'}],
 '07':[{lesson:'28',text:'预览 provider 的审批与重放边界'}],
 '08':[{lesson:'28',text:'取消之后，为什么仍要核对已发生动作'}],
 '13':[{lesson:'15',text:'清空当前消息不等于删除历史检查点'}],
 '14':[{lesson:'15',text:'消息重置的批处理与恢复对照'}],
 '16':[{lesson:'28',text:'原生审批与 SDK 审批是两条路径'},{lesson:'15',text:'恢复后验证消息状态'}],
 '18':[{lesson:'24',text:'预算主体、默认规则与权限条件'}],
 '20':[{lesson:'24',text:'任务预算与网关周期预算分别验收'}],
 '23':[{lesson:'24',text:'计数、缺 usage 与真实账单的区别'}],
 '31':[{lesson:'15',text:'状态重置恢复用例'},{lesson:'24',text:'预算生效条件与故障用例'}],
};

export const interviewSupplements={
 '28':[{
  validationReport:previousReport,
  title:'同一个 Agent 只换 provider，为什么原来的审批与重试方案可能失效？',
  version:provider.version,status:provider.status,applies:provider.applies,
  answer:['先核对实际模型对象选择，再区分 SDK 工具、原生工作区工具、各自执行器及审批路线。','此预览版不能回答原生审批；原生动作可能已发生，取消或响应失败后先查回执和状态，按业务幂等条件决定重试。','旧 alpha.8 SessionState 不能直接当 Runner RunState。需按发行迁移说明处理未结束的运行、审批和会话；测试和认证配额分开说明。'],
  followup:'怎样设计一个不调用真实模型的合同测试？它能证明哪些行为，不能证明哪些行为？',
  rubric:['说清版本与预览状态','区分执行器及审批','用状态与迁移证据回答'],refs:sdkRefs,
 }],
 '15':[{
  validationReport:previousReport,
  title:'清空聊天后服务恢复又出现旧消息，你会检查哪些状态操作？',
  version:reset.version,status:reset.status,applies:reset.applies,
  answer:['检查 reducer 是否识别清空标记，并比较批次顺序、分批归并和重放结果；不要只检查 UI。','用 old、dropped、RESET、kept 和 null checkpoint 构造对照。此版本实验性通道的修复已经在本地重现，不代表所有通道都有同一问题。','分别列出当前上下文、历史检查点、store、缓存和日志的生命周期。清空当前消息不能作为历史副本已删除的证据。'],
  followup:'同一输入直接执行、批处理和重启恢复，怎样证明最终状态一致？还缺哪些真实持久化器证据？',
  rubric:['明确适用通道','覆盖批处理与重放','区分清空和历史保留'],refs:reset.refs,
 }],
 '24':[{
  validationReport:previousReport,
  title:'设置了每人预算，为什么仍可能超额，或换一个 key 后行为不同？',
  version:budget.version,status:budget.status,applies:budget.applies,
  answer:['先核对计数主体是任务、key 还是用户；同范围自身预算可以替代默认值，默认 key 规则不能直接充当个人不可覆盖上限。','核对 UTC 窗口、创建时刻、模式及版本。此网关请求前检查、响应后记账，没有在途预留，因此并发仍可能超额。','逐项验证多 key、近额度并发、缺 usage、Redis 故障和 Cloud/自托管差异。若要求硬约束，另设计预留、结算与对账，并报告测试覆盖范围。'],
  followup:'一次串行请求被拒绝，能否证明并发额度封顶？你需要哪些计数、请求和账单证据？',
  rubric:['解释主体与覆盖规则','说明并发和模式条件','提出可测量验收'],refs:budgetRefs,
 }],
};

for (const [date, batch] of [[december7, december7Updates], [december10, december10Updates], [december14, december14Updates], [december17, december17Updates], [december20, december20Updates], [december23, december23Updates], [updateDate, updates]]) {
  const report = '/downloads/validation-' + date + '.md';
  for (const { lesson, interview, ...item } of batch) {
    const refs = [...new Set(item.sections.flatMap(section => section.refs))];
    (lessonSupplements[lesson] ??= []).unshift({ ...item, date, refs, validationReport: report });
    (interviewSupplements[lesson] ??= []).unshift({
      ...interview, version: item.version, status: item.status, applies: item.applies,
      refs, validationReport: report,
    });
    for (const id of item.related) {
      (relatedUpdateLinks[id] ??= []).push({ lesson, text: item.title });
    }
  }
}

export const recentUpdates = updates.map(({ lesson, title, version, status }) => ({
  lesson, title, label: status === '预览版' ? version + ' · 预览版' : version,
}));

export const updateNotes = `

## 2026-11-25 版本案例

第 28、15、24 课收录 CodexProvider alpha.1、LangGraph 实验性消息通道、Langfuse 网关预算三个案例。各自的定向测试与适用范围见[当期验证记录](validation-2026-11-25.md)。

## 2026-12-07 课程补充

第 04、08、13、16、18、21、23、24、26、28、31 课新增案例与原创面试追问。各节标明具体版本、核验方式和适用条件。来源、复现命令与局限见[当期验证记录](validation-2026-12-07.md)。

## 2026-12-10 课程补充

第 13、14、18、23 课新增完整会话轮次、文件记忆迁移、网关模型访问策略、工具调用追踪及对应的原创面试题。[当期验证记录](validation-2026-12-10.md)包含适用版本和复现命令。

## 2026-12-14 课程补充

第 07、08、15、21、31 课新增检查点失败、事件流迁移、长任务持续推理预览、评委解析时序和 Dify 升级验收，以及对应的原创面试题。[当期验证记录](validation-2026-12-14.md)包含版本条件和测试步骤。

## 2026-12-17 课程补充

第 16、20、22、27、31 课新增工具结果恢复、超时、托管评估预览、自助微调停用及 Webhook 回执案例。[本期验证记录](validation-2026-12-17.md)列出适用版本和实测边界。

## 2026-12-20 课程补充

第 08、26、28 课补充 GPT-Live 摄像头与委托、MCP 续连和 Codex 预览版工具输出校验，并新增对应原创面试题。[本期验证记录](validation-2026-12-20.md)列出适用条件与实测范围。

## 2026-12-23 课程补充

第 15、20 课更新流式会话首条输入的恢复条件与 Agent 循环预算实验功能。两道原创题附条件、参考答案和测试入口。[本期验证记录](validation-2026-12-23.md)记录固定版本和用例范围。

## 2026-12-26 课程补充

第 15、31 课更新 LangGraph 预览消息通道迁移与 Dify 滚动升级恢复顺序，并加入两道原创面试题。[本期验证记录](validation-2026-12-26.md)附适用版本、测试范围和来源。
`;
