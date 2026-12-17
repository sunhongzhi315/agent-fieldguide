export const updateDate = '2026-12-17';

export const updates = [
  {
    id: 'maf-resume-completed-tool', lesson: '16', title: '模型调用失败后，用原会话续接已完成的工具结果',
    version: 'Microsoft Agent Framework Python Core 1.28.0', status: '固定版本案例',
    applies: '使用该版本本地会话历史的 Agent。工具已返回结果，紧接的模型请求失败。服务端托管历史和进程崩溃时的行为需要单独验收。',
    evidence: '本地给合成工具配了模型替身，故意让工具返回后的模型调用失败。流式和非流式各验证一次。把会话序列化并恢复后，重试收到同一条调用及其结果，工具只执行了一次。',
    sections: [
      { title: '核对重试真正收到的上下文', body: '恢复时检查同一 call_id 的工具请求与结果是否都在模型输入中，也要数实际工具执行次数。1.28.0 在本实验的失败路径保存已完成结果，下一次用原会话续跑可利用这段历史。', refs: ['maf-128-release', 'maf-128-recovery-tests'] },
      { title: '外部副作用需要自己的回执', body: '应用进程可能在工具写入外部系统后、框架拿到结果前崩溃。保存业务意图和幂等键，恢复时先查系统回执。核对旧审批是否仍覆盖当前参数与用户权限。', refs: ['idempotent', 'maf-128-recovery-tests'] },
    ],
    exercise: '给查询工单的合成工具加调用计数。让模型先请求工具，再故意在下一次请求失败。序列化并恢复同一会话，对照流式和非流式的实际次数与调用配对。随后用测试业务系统尝试外部写成功但应用没拿到回执的分支。',
    related: ['07', '13', '15', '23'],
    interview: {
      title: '工具已完成后模型报错，恢复同一会话前要核对什么？',
      answer: ['先找工具调用、工具结果和实际执行回执。对照 call_id 核对发送给模型的上下文。', '用合成输入比较流式和非流式的会话恢复，记录真实工具执行次数。', '外部写结果不明时按业务幂等键查询。继续执行前复核权限和审批。'],
      followup: '如果目标系统已写入，进程却在会话保存前退出，如何设计恢复？',
      rubric: ['确认调用结果成对', '说明框架恢复的范围', '用业务幂等键确认结果'],
    },
  },
  {
    id: 'langgraph-sync-step-timeout-deprecation', lesson: '20', title: 'LangGraph 同步调用超时后，检查节点是否已经执行',
    version: 'LangGraph Python 1.3.4', status: '固定版本案例',
    applies: '在 Python 图上设置 step_timeout 的调用方。关注 invoke 或 stream 的弃用提示，以及迁移到异步客户端、异步节点后的取消边界。',
    evidence: '本地同步节点先结束，调用方之后收到 TimeoutError 和弃用提示。可取消的异步节点先收到取消信号，调用方随后收到 TimeoutError。',
    sections: [
      { title: '同步接口的时间限制会报警，已运行线程仍会继续', body: '1.3.4 弃用在同步 invoke 和 stream 路径使用 step_timeout。同步节点已经开始时，框架会等待它返回，再报超时。官方在 1.3.4 的实现中注明计划从 1.4 开始拒绝这个配置组合。', refs: ['graph-134-release', 'graph-134-step-source'] },
      { title: '迁移时核对取消是否走到真实依赖', body: '用 ainvoke 或 astream 运行响应取消的异步节点时，框架能在截止时向节点发送取消信号。在异步入口中执行的同步节点仍可能在工作线程继续运行。应用要单独设置网络超时，核对外部写回执和任务总时限。', refs: ['graph-134-step-source', 'python-async', 'idempotent'] },
    ],
    exercise: '让同步和异步合成节点分别记录开始、结束或取消，再记录调用方看到超时的时点。对真实依赖补测请求停止、连接回收及已发生写入。',
    related: ['07', '08', '15', '31'],
    interview: {
      title: '同步图报出 TimeoutError 后，为什么应用仍要查业务回执？',
      answer: ['同步入口不能中断已经运行的线程，错误可能在节点返回之后才出现。', '迁移到异步入口后核对节点是否真正响应取消。同步工具可能仍在后台工作。', '任务时限、客户端超时、取消信号及外部系统回执分别验收。'],
      followup: '怎样为一个耗时不稳定的写工具做超时与重复执行测试？',
      rubric: ['区分报错和执行', '理解异步取消条件', '保留外部回执'],
    },
  },
  {
    id: 'agents-managed-outcome-preview', lesson: '22', title: '用托管评估检查一次 Agent 的交付',
    version: 'OpenAI Agents API 公开 Beta · 2026-12-14', status: '预览版',
    applies: '支持此功能的托管 Agents API 会话。用可审查的目标作为评估标准，例如要求工单归纳包含指定字段和可核对证据。',
    evidence: '已核对公开 Beta 更新记录、输入事件及结果事件结构。样例是评估设计练习，真实模型、账户资格、费用和判定质量需另验。',
    sections: [
      { title: '给单次任务定义通过条件与修订次数', body: '在会话输入事件 agent.session.input.set_outcome 中提供 outcome.input。官方以 max_iterations=2 举例，第一次判为 needs_revision 时可以修订一次并重新评估。记录评估事件、回合和使用量，再决定是否交付或请人工复核。', refs: ['openai-outcomes-create', 'openai-outcomes-stream', 'openai-202612-changelog'] },
      { title: '固定发布验收继续独立运行', body: '每次任务的评估能发现具体交付缺口。发布前仍用保留集、固定评估标准和业务断言比较质量、权限与成本。评估模型给出通过后，应用仍根据可信回执确认真实动作，并按业务权限规则处理写入。', refs: ['openai-outcomes-stream', 'eval', 'idempotent'] },
    ],
    exercise: '用合成工单报告设计首次通过、修订后通过、评估失败三组预览事件。检查回合数、成本和接管状态，再比较评估与人工抽查的一致性。',
    related: ['15', '20', '21', '23'],
    interview: {
      title: '托管评估判定通过后，怎样确认 Agent 达到了实际业务目标？',
      answer: ['保存评估规则、判定与回合，记录是否有修订和额外费用。', '用业务系统回执确认真正的动作和对象范围。', '发布验收使用独立保留集与确定性检查，比较误放行和处理时延。'],
      followup: '评估第一次要求修订时，你会怎样限制重复操作与任务预算？',
      rubric: ['解释预览机制', '区分判定与业务证据', '核对修订成本'],
    },
  },
  {
    id: 'openai-ft-shutdown', lesson: '27', title: '自助微调 API 停用后，核对现有模型和迁移窗口',
    version: 'OpenAI API · 2026-12-15', status: '官方文档案例',
    applies: '原来调用 OpenAI 自助微调任务接口、使用微调模型推理或依赖微调记录的项目。',
    evidence: '核对官方停用公告及模型列表接口。项目资格、现有模型、历史文件及实时推理需由对应账号核实。',
    sections: [
      { title: '训练入口停用，旧模型按各自的基础模型日期验收', body: '自助微调 API 和控制台入口于 2026 年 12 月 15 日停用。公告列出的任务相关调用会返回 HTTP 410。用项目的模型列表确认仍可访问的微调模型，并查对应基础模型停用日。停用前保存过文件 ID 且有权限的项目，可检查相关训练与结果文件是否仍可取得。', refs: ['openai-ft-deprecation', 'openai-model-list'] },
      { title: '让服务切换有可比的质量和回退证据', body: '清点生产路由、评测器、构建任务和历史数据。用同一保留集衡量候选模型的质量、延迟和每次成功任务成本。为依赖已停模型的任务设明显的错误和接管路径。LoRA 与 RAG 的通用选型仍按原教材的业务归因执行。', refs: ['openai-ft-deprecation', 'eval', 'lora'] },
    ],
    exercise: '用三条合成记录练习。分别处理训练接口 410、项目模型列表仍有旧模型、旧基础模型已经停用。交付模型清单、迁移验证和任务接管规则。',
    related: ['04', '21', '24', '31'],
    interview: {
      title: '训练接口返回 410，怎样判断现有推理服务是否也受影响？',
      answer: ['分别查看训练任务接口和项目模型列表。', '把在用微调模型对应到基础模型的停用时间，逐个验证推理。', '检查依赖任务记录的流程，并用与旧版本相同的保留集验收新模型。'],
      followup: '旧模型无法再调用时，你会用哪些保留数据建立可比基线？',
      rubric: ['查清训练与推理的范围', '按模型验收迁移', '保留可比较证据'],
    },
  },
  {
    id: 'openai-org-webhook-test-receipt', lesson: '31', title: '组织级 Webhook 测试通过后，核对接收端回执',
    version: 'OpenAI Admin API · 2026-12-15', status: '官方文档案例',
    applies: '组织具有对应 Admin API 权限，且正在验收组织级 Webhook。项目级接口和不同类型的事件使用各自的接收规则。',
    evidence: '核对组织级测试接口文档。返回结果的 success 字段表示测试请求完成，接收端状态见 status_code。',
    sections: [
      { title: '分别记录测试请求结果与目标端响应', body: '这个测试接口返回 success=true 时，目标端仍可能返回 HTTP 500。验收须检查 status_code。接收端返回 2xx 后，再用事件 ID 跟踪是否完成预期处理。', refs: ['openai-webhook-admin-test', 'openai-202612-changelog'] },
      { title: '让多次交付保留同一条业务回执', body: '在接收路径验证签名，给事件建立去重键，快速确认并按应用流程安排处理。测试覆盖重复交付、后台处理失败和恢复后的最终回执。管理端凭据由专门的部署流程保管。', refs: ['openai-webhook-guides', 'idempotent'] },
    ],
    exercise: '用合成测试结果比较目标返回 204、500，以及返回 2xx 后后台任务失败三种情况。分别记录接收和业务处理结果。',
    related: ['07', '08', '20', '23'],
    interview: {
      title: 'Webhook 测试返回 success=true，但业务通知没有处理，你会怎么查？',
      answer: ['读取目标 Webhook 的 status_code，确认其响应。', '以事件 ID 查签名校验、去重、任务队列与业务终态。', '补测重复交付和后台异常，记录可重放的故障演练。'],
      followup: '接收端 204 但下游失败，怎样发现并恢复这一条事件？',
      rubric: ['区分测试和接收结果', '核对后台终态', '设计去重和恢复证据'],
    },
  },
];
