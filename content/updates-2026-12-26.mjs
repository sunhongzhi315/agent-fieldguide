export const updateDate = '2026-12-26';

export const updates = [
  {
    id: 'graph-136-transcript-migration', lesson: '15',
    title: '更换 LangGraph 消息通道后，检查旧会话和新增会话',
    version: 'LangGraph Python 1.3.6 · TranscriptChannel', status: '预览版',
    applies: '固定使用 LangGraph 1.3.6 和 langgraph-checkpoint 4.4.2。TranscriptChannel 自身处于 Beta，需要实现 get_transcript 的 checkpointer。',
    evidence: '用 InMemorySaver 对照 1.3.5 / checkpoint 4.4.1 与 1.3.6 / checkpoint 4.4.2。旧组合九项中六项失败，新组合九项均通过。新组合另通过一个检索文本写入用例。',
    sections: [
      { title: '同一个 thread_id 更换通道后先读回消息', body: '实验先保存两轮合成对话，再换通道写第三轮。新版同步和异步路径均保留六条消息的顺序。覆盖 DeltaChannel 和 add_messages 分别切入 TranscriptChannel，以及从 TranscriptChannel 分别切回两者。', refs: ['graph-136-release', 'graph-136-migration-tests'] },
      { title: '旧会话保留列表，新会话才按新格式存储', body: '测试中的旧列表或 DeltaChannel 会话切到 TranscriptChannel 后仍写列表。没有旧消息的线程可以从后续非空写入开始生成 transcript。需要按消息检索的应用应另验旧线程覆盖率、索引内容和权限。', refs: ['graph-136-migration', 'graph-136-transcript-contract', 'graph-136-migration-tests'] },
      { title: '在实际持久化器上验收重启与回退', body: '迁移前保留可读快照，按会话类型抽样。迁移后核对消息 ID、顺序和可见范围，复查历史检查点和继续写入，再在目标数据库上演练重启。回退前确认旧代码是否能读新写入格式。', refs: ['graph-136-transcript-contract', 'durable', 'memory'] },
    ],
    exercise: '选两轮旧对话和一轮新对话，对照四种通道切换并读回标识和顺序。检查旧线程实际存的是列表还是引用，再用新线程验证自定义检索文本，对照重启前后的回读和搜索结果。',
    related: ['13', '14', '31'],
    interview: {
      title: '切到 TranscriptChannel 后，旧会话还能对话，为什么仍要核对检索覆盖率？',
      answer: ['用同一个 thread_id 核对迁移前后消息顺序和续写，明确 1.3.6 与对应 checkpoint 版本。', '旧列表和旧增量会话仍可能按列表保存。验证存储形态、新线程和检索索引，确认哪些历史能够检索。', '使用目标持久化器演练重启和回退，核对 ID、权限、历史以及新写入的可读性。'],
      followup: '怎样用切入、切出和新线程三个样本，区分历史保留、索引覆盖和生产恢复？',
      rubric: ['区分历史保留与存储格式', '明确预览版和持久化条件', '提出迁移验证步骤'],
    },
  },
  {
    id: 'dify-1211-resume-rolling-upgrade', lesson: '31',
    title: 'Dify 灰度升级先更新恢复进程，回滚时最后撤掉',
    version: 'Dify 1.21.1 · Graphon 0.10.0', status: '官方文档案例',
    applies: '自托管 Dify 1.21.0 到 1.21.1 的滚动升级。重点是有暂停待恢复的 Workflow 或 Chatflow，以及使用已发布应用 OpenAPI 流的客户端。',
    evidence: '核对了官方发行说明和两个上游变更的原文。混合版本集群、存储迁移与客户端实际事件须在目标环境验收。',
    sections: [
      { title: '恢复进程先兼容新旧检查点', body: 'Graphon 0.10.0 可读取旧回复检查点，暂停时写入 v4。Dify 1.21.0 的恢复进程无法读取 v4。按官方升级顺序先排空旧恢复消费者，让新版恢复进程接管，再让新版 API、Builder 和触发器开始写入。', refs: ['dify-1211-release', 'dify-1211-legacy-resume'] },
      { title: '回滚前追踪仍使用 v4 的运行', body: '回滚写入侧时继续用新版进程恢复。暂停接收新工作流，排空队列并等待使用 v4 的运行完成，包含再次暂停的任务。最后回退恢复进程。记录任务版本和目标系统实际回执，便于核对重复与结果未知。', refs: ['dify-1211-release', 'dify-1211-legacy-resume', 'idempotent'] },
      { title: '前端用已发布应用入口重放一遍', body: '1.21.1 的已发布应用 OpenAPI 流省略节点、循环及迭代的输入、输出与 token 用量，也省略注释回复。升级前检查客户端是否依赖这些字段，再用测试任务验证进度、最终结果和用量数据来源。', refs: ['dify-1211-release', 'dify-1211-openapi'] },
    ],
    exercise: '在隔离环境分别保留一个旧检查点任务和一个新版暂停任务。记录恢复进程版本、读回结果、最终业务回执和已发布应用事件。模拟回滚时保留新版恢复进程直到 v4 任务完成。',
    related: ['08', '15', '16', '23'],
    interview: {
      title: 'Dify 的新版恢复进程能读旧检查点，为什么回滚时还要保留它？',
      answer: ['新版暂停时可能已经写出 v4，旧恢复进程读不了。先排空旧恢复消费者，再允许写入新版检查点。', '回滚写入侧时保留新版恢复消费者，停止新增工作流，确认所有使用 v4 的任务完成后再回滚它。', '分别验证旧任务续跑、新任务再次暂停、已发布应用流字段变化及最终业务回执。'],
      followup: '恢复队列看起来已经清空时，如何找出仍在等待人工确认的 v4 任务？',
      rubric: ['说明检查点读写的版本关系', '给出升级和回退的顺序', '覆盖暂停任务与客户端回归'],
    },
  },
];
