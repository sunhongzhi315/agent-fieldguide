export const updateDate = '2026-12-14';

export const updates = [
  {
    id: 'langgraph-async-checkpoint-failure', lesson: '07', title: '异步检查点保存失败后，先核对已发生的写操作',
    version: 'LangGraph 1.3.2 / 1.3.3', status: '固定版本案例',
    applies: 'Python StateGraph 使用 checkpointer 且以 durability="async" 运行。验证针对检查点保存失败，单个任务的 put_writes 失败有不同语义。',
    evidence: '用合成节点和 InMemorySaver 注入一次保存错误。1.3.2 异步组执行到第三步。1.3.3 异步组让已开始的第二步完成，第三步未启动。两个版本的同步组在第一步后的保存失败时停止。',
    sections: [
      { title: '把报错时点和运行进度分开看', body: '异步模式会在保存未返回时继续工作。1.3.3 发现检查点保存失败后，在下一次调度前停止；失败被发现前已启动的节点仍可能将操作做完。本地实验两版都只保存了较早状态，已经执行的节点数与可恢复的步骤数有差异。', refs: ['graph-133-release', 'graph-async-save-pr', 'graph-133-loop'] },
      { title: '恢复前先查业务回执', body: '检查点记录图的状态，外部订单、消息与支付分别由目标系统确认。用同一业务幂等键查询执行状态，再决定续跑、补偿或人工处理。把同步与异步保存的等待成本、可接受的在途操作和告警触发点列入上线验收。', refs: ['graph-async-save-pr', 'durable', 'idempotent'] },
    ],
    exercise: '给三个合成节点分别记录是否执行，以及最近一次成功保存进度。让第一步后的 checkpoint 保存失败，用 1.3.2 和 1.3.3 对照同步及异步模式。再用自己的测试存储核对重启恢复和业务回执。',
    related: ['08', '15', '20', '31'],
    interview: {
      title: '第三个节点未启动，为什么恢复前还要查询第二步的业务回执？',
      answer: ['异步保存的失败可能在第二步已开始后才被发现。停止后续调度仍允许已开始的工作留下副作用。', '对照最近一次成功的 checkpoint 和外部系统回执，确认每一步是否已执行、是否已保存。', '按同一业务幂等键恢复，结果未知时先查证或人工处理。用测试存储复现保存失败和进程重启。'],
      followup: '怎样证明升级后少执行了后续节点，同时已发生的业务操作也不会重做？',
      rubric: ['区分调度与存储', '考虑已启动的节点', '用真实回执确认恢复行为'],
    },
  },
  {
    id: 'langgraph-event-stream-migration', lesson: '08', title: 'LangGraph v3 事件流弃用后，按业务需要迁移',
    version: 'LangGraph 1.3.3 · langgraph-sdk 0.4.17', status: '固定版本案例',
    applies: '使用 Python StateGraph v3 事件流，或通过 Python SDK 的 threads.stream 订阅部署端的应用。原课程 1.2.25 的固定版本练习按原版本运行。',
    evidence: '在本地合成 StateGraph 上，两种 v3 入口都发出弃用警告。改用 v2 的 stream 和 astream 后，均得到同一条自定义进度及状态更新。SDK 同步和异步入口也发出警告。',
    sections: [
      { title: '先分清本地图和远程订阅', body: 'LangGraph 1.3.3 弃用 stream_events 或 astream_events 的 v3 入口，计划于 1.4.0 移除。官方建议使用 stream 或 astream，配置 version="v2" 和所需的 stream_mode。迁移时明确前端读取哪些事件、如何表示子图路径，以及哪个回执代表任务完成。', refs: ['graph-133-release', 'graph-133-pregel', 'graph-stream-migration'] },
      { title: '远程调用先确定从哪里开始读', body: 'langgraph-sdk 0.4.17 弃用 client.threads.stream，计划于 0.5.0 移除。新建并读取一次运行使用 runs.stream，接回现有运行使用 runs.join_stream，跟随线程的多次运行使用 threads.join_stream。分别验证连接断开后的事件回读、取消和终态，避免因重连再次创建任务。', refs: ['graph-0417-release', 'graph-0417-sdk-threads', 'graph-stream-migration'] },
    ],
    exercise: '先在本地图按 v2 读取 custom 和 updates，比对同步、异步消费者的类型、子图路径和内容。再在测试部署断开一次连接，使用原 run ID 接回，检查任务数、重复事件和最终回执。',
    related: ['15', '23', '28'],
    interview: {
      title: '弃用 v3 事件流后，前端断开再连接应该启动新运行还是接回原运行？',
      answer: ['先找到原任务持久化的 run ID。重新连接原运行的流可以保留任务身份。发起新运行应绑定新的业务意图。', '区分按 run 恢复和按 thread 订阅。记录事件光标、重复处理规则和业务终态。', '本地图改用 v2 时同时验证消息、进度和子图路径。随后用真实部署复测断连和取消。'],
      followup: '迁移后出现重复进度或一次任务创建两次，你会分别核对哪些 ID 和回执？',
      rubric: ['区分本地流与远程 SDK', '说清创建和接回', '验证事件及业务回执'],
    },
  },
  {
    id: 'persistent-reasoning-business-deadline', lesson: '15', title: '用持续推理前，分别设计模型截止时间和业务截止时间',
    version: 'GPT-6.3 Astra · Responses API · 2026-12-11 Beta', status: '预览版',
    applies: 'OpenAI 官方 Beta。适合可自动检查成果的长任务，例如生成排班并验证约束。上线前确认账号可用性、客户等待时间、任务费用及数据留存要求。',
    evidence: '本案例按官方更新记录和 API 文档核对参数、时间与恢复语义。课堂练习使用合成事件，真实 Beta 请求、模型质量、耗时和费用需在有资格的环境中验证。',
    sections: [
      { title: '给模型的时间与业务预算分别设计', body: '当前只支持 GPT-6.3 Astra 的 Responses API 路径，设置 reasoning.experimental.persistent.deadline 为 "24h"，加入托管 clock 工具，并省略 reasoning.effort。后台排队和等待工具都占用模型时间。后台模式会临时保存响应数据，即使设置 store=false，审批时也要按账号和数据规则核对。应用仍需设置用户可等多久、何时停止提交新工作，以及费用和工具权限上限。', refs: ['openai-202612-changelog', 'persistent-reasoning-beta', 'responses-background-window'] },
      { title: '用回执决定继续、接管还是结束', body: '读取 reasoning_deadline 的 UTC 截止时间。普通工具结果或运行中的补充指令沿用已有时间窗。续期使用文档规定的 configuration_update，应用应先核对业务截止时间和审批。超过模型截止时间可得到 incomplete 和 reasoning_deadline_exceeded，已启动的步骤可能之后才完成。把外部写入结果独立持久化，恢复前先核对业务回执。', refs: ['persistent-reasoning-beta', 'idempotent'] },
      { title: '迁移前选择正确的历史保存方式', body: '续接已保存的响应可以用 previous_response_id。无状态 HTTP 路径按文档从第一轮请求加密推理内容，再按顺序保留输出项、工具结果及时间信息。预览版不支持 Conversations API、Responses 的 truncation 参数与该 API 的 multi-agent 功能。', refs: ['persistent-reasoning-beta', 'conversation'] },
    ],
    exercise: '用固定排班约束设计四个回放样本，包含排队超出业务时限、工具跨截止时间、模型返回 incomplete、外部写成功但回执保存前中断。分别检查状态、终止规则与是否重复写入。通过后再用只读输入比较固定推理强度与 Beta 的正确性、总耗时和 token 用量。',
    related: ['07', '08', '20', '24'],
    interview: {
      title: '模型允许工作 24 小时，为什么业务仍可能需要在 10 分钟时停止或接管？',
      answer: ['模型、队列、工具、业务和连接都有各自的时间边界。业务截止时间应由应用执行。', '保留运行 ID、模型截止时间和业务回执。收到 incomplete 后核对已启动工具的结果，再按授权决定恢复、补偿或交给人工。', '对长任务验证质量、费用、数据留存和低延迟备选路径。预览版的可用范围按官方协议和账号验证。'],
      followup: '工具写入成功后应用崩溃，怎样恢复同一任务并避免重复写入？',
      rubric: ['区分两类截止时间', '处理未完成和副作用', '说明预览版及验收范围'],
    },
  },
  {
    id: 'promptfoo-grader-after-hook', lesson: '21', title: 'Promptfoo 评委配置应在 beforeEach 返回后核对',
    version: 'Promptfoo 0.128.0', status: '固定版本案例',
    applies: '使用套件中已配置的评委 ID，且 eval 通过 beforeEach 修改测试配置的场景。升级时同时核对 Node 版本和已保存评测的恢复策略。',
    evidence: '执行固定标签的评测步骤与评委解析函数。Python 经 JSON 回传后，修改的测试级评委和新增的类型化评委都解析到新实例。未修改的嵌套断言仍使用原实例。',
    sections: [
      { title: '用可序列化的 ID 跨过 hook 边界', body: '0.128.0 先使用 beforeEach 返回的测试配置，再把其中的评委引用解析为套件已配置的 provider 实例。Python hook 使用 JSON 往返，函数和实例行为无法随 JSON 保留。hook 传回 ID 与断言配置，评测引擎负责在运行前重新绑定。', refs: ['promptfoo-0128-release', 'promptfoo-0128-engine', 'promptfoo-0128-grading'] },
      { title: '把新运行与恢复分开验收', body: '用合成数据记录 hook 前后配置、最终评委 ID 和断言结果。恢复已完成行可能跳过 beforeEach。固定源码对需要比较的 select-best 行有单独的引用解析路径，仍需要用真实保存格式测试恢复。', refs: ['promptfoo-0128-engine', 'promptfoo-grader-hook'] },
    ],
    exercise: '配置两名合成评委，让 Python hook 切换测试级 ID，保留一个嵌套断言并新增一个带独立评委的断言。比较 hook 前后 JSON 与实际接收的评委实例，再测试评测中断恢复。',
    related: ['22', '23', '31'],
    interview: {
      title: 'Python hook 返回了新评委 ID，怎样证明评测系统确实用了它？',
      answer: ['保存 hook 前后的可序列化配置，区分传递的 ID 与运行对象。', '在评委真正被解析和调用处记录实例身份。用不同可识别回执验证测试级、单断言和嵌套断言。', '对恢复流程做单独对照，确认已完成行、未完成行和比较行如何装配评委。'],
      followup: '如果配置里同一个标签指向不同模型，什么证据能让团队复现实验？',
      rubric: ['理解 JSON 边界', '证明实际评委选择', '覆盖恢复路径'],
    },
  },
  {
    id: 'dify-121-agent-upgrade-credentials', lesson: '31', title: '升级 Dify 1.21.0 时，核对跨服务的 Agent 凭据',
    version: 'Dify 1.21.0', status: '官方文档案例',
    applies: '运行独立 agent_backend，并由 api 或 worker 调用受保护 Agent 管理接口的 Dify 部署。具体拓扑和配置来源以目标环境为准。',
    evidence: '核对正式发行说明的破坏性变更、配置表和升级清单。没有在真实 Dify 环境改密钥或运行任务。',
    sections: [
      { title: '升级时同时检查调用方和接收方', body: '发行说明要求由密钥系统向 agent_backend 的 DIFY_AGENT_API_TOKEN 和 api/worker 的 AGENT_BACKEND_API_TOKEN 提供相同的非空值。受保护接口在接收端缺少该配置时返回 503。按发行说明在生产环境覆盖 Compose 的开发默认值。', refs: ['dify-121-release'] },
      { title: '按服务记录生效证据', body: '升级清单分别列明服务版本、引用的密钥版本和重启状态。日志只保留核验结果与任务 ID。按测试环境实际凭据验证调用成功、异常被阻止、工作状态可恢复，再滚动到下一组服务。', refs: ['dify-121-release'] },
    ],
    exercise: '准备一套非生产升级清单，注明 api、worker、agent_backend 的版本、密钥版本引用、健康探针和回滚路径。用合成任务验证端到端调用及升级期间的失败回执。',
    related: ['05', '18', '26'],
    interview: {
      title: 'Dify 升级后网页正常，为什么 Agent 任务可能仍返回 503？',
      answer: ['找到真正处理 Agent 任务的服务。核对调用方和接收方的版本、配置来源和生效状态。', '检查 1.21.0 的升级规则及安全日志。用独立合成任务定位凭据配置、基础网络或运行时问题。', '按服务保留测试结果与回滚点，日志和交付清单避免记录密钥值。'],
      followup: '分批升级时，怎样设计可回滚的服务配置和验收顺序？',
      rubric: ['找到真实服务链路', '核对双端配置', '形成可回滚的验收证据'],
    },
  },
];
