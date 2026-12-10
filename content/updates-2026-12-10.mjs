export const updateDate = '2026-12-10';

export const updates = [
  {
    id: 'retain-complete-session-turns', lesson: '13', title: '限制会话历史时，按完整轮次裁剪',
    version: 'Agents SDK 0.26.2 / 0.27.0', status: '固定版本案例',
    applies: '应用通过 Runner 管理 SQLiteSession，且每个保存的完整轮次只在开头有一条用户消息。跨轮引用或一轮混有多条用户消息时，先用应用明确的轮次边界划分。',
    evidence: '两版各通过四个本地场景。默认截取后的模型输入仍以旧助手消息开头。回调只保留完整轮，查到历史但没有用户消息时在调用模型前报错。已有 SQLite 记录保持原样，成功运行会追加新轮。',
    sections: [
      { title: '先看交给模型的条目序列', body: 'SessionSettings(limit=N) 按条目读取最近的历史。一条消息、推理项、工具调用和工具结果可能分开计数。读到 N 项时第一项可能属于被截断的旧轮次。检查模型实际收到的顺序，特别是关联的推理项、调用与结果。', refs: ['sdk-027-turns'] },
      { title: '保留完整轮，再拼接本次输入', body: '满足轮次假设时，在 session_input_callback 中从裁剪窗口内第一条用户消息开始保留历史。非空窗口找不到用户消息时给出明确错误，适当增大窗口或由应用按轮读取。空历史可以直接发本次输入。用这个回调控制发送内容，历史保留、删除和上下文 token 预算各自验收。', refs: ['sdk-027-turns'] },
    ],
    exercise: '写入两轮合成订单对话，每轮包含用户、推理项、函数调用、工具结果、助手。用 7 项和 4 项窗口，对照默认输入、回调输入、模型调用次数及运行前后 SQLite 记录。再用自家消息格式补测跨轮依赖。',
    related: ['05', '14', '15'],
    interview: {
      title: '给会话设置最近 7 项后，怎样保证工具调用及其上下文还成对？',
      answer: ['先把存储条目和业务轮次对应起来。读取条目上限可能落在一轮中间。', '用明确的轮次边界跳过开头残片。非空窗口缺少可用边界时，先解决读取范围，再调用模型。', '用模型实际入参和数据库前后状态对照，分别验收发送窗口、历史保留及本次写入。'],
      followup: '同一轮允许多条用户消息时，怎样让裁剪仍按业务轮次工作？',
      rubric: ['识别条目和轮次的差异', '说明调用和结果的关联', '验证发送与保存两处'],
    },
  },
  {
    id: 'file-memory-migration-scope', lesson: '14', title: '迁移文件记忆前，先核对存储范围和旧数据',
    version: 'Microsoft Agent Framework Python 1.26.0', status: '固定版本案例',
    applies: '正在使用 Python 的旧版实验性文件记忆接口，或准备引入 FileMemoryProvider 的应用。',
    evidence: '本地 1.26.0 实测旧 MemoryFileStore 发出弃用警告，新 provider 默认隔离两个会话，显式相同 scope 可共享，不同租户 scope 保持隔离。',
    sections: [
      { title: '先列出旧实现承担的职责', body: '1.26.0 将 MemoryContextProvider、MemoryFileStore 等旧实验接口标为弃用，官方计划在 2026 年 12 月 31 日之后移除。该版本仍支持旧导入和已存记忆。FileMemoryProvider 使用新的存储布局，自动提取、对话记录和旧文件搬迁需要应用各自处理。', refs: ['maf-126-memory-release'] },
      { title: '用真实业务身份设计共享范围', body: '新 provider 默认按会话读取，也可用显式 scope 让多个会话共享。若按用户持久化，由服务端从已授权的租户与用户身份派生 scope，并测试同名用户在不同租户的隔离。另验旧数据读取、回滚及删除或撤回流程。', refs: ['maf-126-memory-release', 'repo-maf'] },
    ],
    exercise: '用两位合成用户及每人两个会话写入同名记忆文件，分别验证默认读取、同一用户显式共享和跨租户隔离。再用旧格式副本演练迁移，记录旧文件、新索引和回滚恢复结果。',
    related: ['13', '15', '28'],
    interview: {
      title: '替换文件记忆接口后，为什么用户换会话就读不到偏好？',
      answer: ['核对原数据与新布局是否显式迁移。把自动提取、对话记录和记忆读写列成独立职责。', '默认按会话访问。共享需要由可信业务身份派生 scope，并按租户隔离。', '用旧数据副本验收读写和回滚，再检查撤回、删除和两用户隔离。'],
      followup: '同一个人跨会话共享时，怎样验证跨租户同名用户仍然互相隔离？',
      rubric: ['识别弃用和迁移条件', '解释默认和显式范围', '提出可核查的回滚测试'],
    },
  },
  {
    id: 'gateway-model-policy-precedence', lesson: '18', title: '同时命中组、用户和密钥策略时，计算实际可用模型',
    version: 'Langfuse AI Gateway v4.94.0', status: '固定版本案例',
    applies: '仅针对 v4.94.0 网关模型访问策略。组策略还取决于组织的组功能资格。先核对迁移、角色和部署版本。',
    evidence: '用固定标签的策略选择与匹配代码验证四种合成输入。上游鉴权源码和测试另用于核对 key 范围、组资格和缓存的适用边界。',
    sections: [
      { title: '有专用策略时，重新计算允许集合', body: '对有权调用网关且命中策略的请求，已匹配的组、用户和 API key 专用策略取并集，替代 Everyone 默认策略。没有匹配到专用或默认策略时，策略层不给模型授权。另有 key 自身的模型过滤，继续收窄上一步得到的集合。', refs: ['lf-494-policy-service', 'compileGatewayModelAccessPolicies', 'lf-494-policy-auth'] },
      { title: '迁移时检查价格条件与缓存后的行为', body: '首次创建连接且组织还没有策略时，代码会初始化仅允许有定价模型的 Everyone 策略。升级后检查实际策略和迁移结果。上线验收要用同一个 synthetic 账号和 key 比较冷缓存、变更后缓存、组资格与网关实际响应。', refs: ['lf-494-release', 'lf-494-policy-service', 'lf-494-policy-tests'] },
    ],
    exercise: '设一条 Everyone 定价规则，再分别给组、用户和 key 分配三个合成模型。记录匹配的规则、策略并集及 key 过滤后的模型。补测无匹配、无定价及删除策略后的冷暖缓存，用只读模型请求确认测试网关行为。',
    related: ['20', '24', '31'],
    interview: {
      title: '员工有组和用户策略，且使用自己的 key，怎样解释某模型仍不可用？',
      answer: ['先确认网关调用权限和组功能资格，再列出命中的专用策略。', '计算专用策略的并集，核对无专用策略时的默认回退、价格条件和 key 自身过滤。', '同时检查迁移后的配置和缓存刷新，用同一主体实际请求确认。'],
      followup: '将新用户加入组后，怎样判断问题出在绑定、缓存还是匹配逻辑？',
      rubric: ['区分调用权限与模型访问', '算出有效模型集合', '覆盖迁移和缓存'],
    },
  },
  {
    id: 'trace-function-call-correlation', lesson: '23', title: '追踪工具调用时，用 span 和业务回执交叉核对',
    version: 'Agents SDK 0.27.0', status: '固定版本案例',
    applies: '启用 tracing，使用 SDK 默认 trace provider，并由应用自己的 TracingProcessor 选择接收 Runner 函数工具的 call ID。',
    evidence: '本地函数工具先触发 span start，再把同一 span 的 call ID 交给处理器，之后触发 span end。关闭敏感字段采集后回调仍收到 ID，示例导出不含 ID 和工具参数。禁用 tracing 时没有事件。',
    sections: [
      { title: '由处理器决定是否记录 ID', body: '实现 on_function_tool_call_id 后，处理器可通过当前 span 关联函数工具的调用 ID。默认 provider 在 trace_include_sensitive_data=False 时仍传递 ID。SDK 不把它加入共享 span 导出。ID 由模型链路传入，采集前要按本团队的数据规则处理。', refs: ['sdk-027-release', 'sdk-027-trace-processor'] },
      { title: '审批、重试与业务执行需要各自的证据', body: '审批和检查可以在收到 ID 后阻止工具运行。批准后新 span 可能对应同一个 call ID。以 span 区分尝试，再用业务幂等键和执行回执判断外部写入结果。手动 span、其他工具类型和关闭 tracing 的运行不适用这个通知。', refs: ['sdk-027-trace-processor', 'idempotent'] },
    ],
    exercise: '记录两个有相同业务操作 ID 的合成尝试。对照 span ID、回调 ID、审批状态和业务回执，确认面板能区分请求、审批和实际执行，并检查导出字段。',
    related: ['08', '16', '24'],
    interview: {
      title: '追踪里已经收到了工具调用 ID，能直接认定业务操作完成吗？',
      answer: ['回调交代 SDK 处理到哪次函数工具调用，检查或审批仍可能中止执行。', '用 span 区分不同尝试，核对业务库或外部系统回执。避免把模型的调用 ID 直接当业务幂等键。', '核对处理器实际导出字段及数据权限，验证输入参数、结果和 ID 的采集配置。'],
      followup: '同一个调用在审批前后出现两条 span，怎样在面板里展示尝试与业务结果？',
      rubric: ['解释回调的触发点', '用独立回执确认结果', '检查追踪数据采集'],
    },
  },
];
