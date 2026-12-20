export const updateDate = '2026-12-20';

export const updates = [
  {
    id: 'gpt-live-camera-and-delegation', lesson: '08',
    title: '实时语音助手如何停用摄像头并继续处理任务',
    version: 'OpenAI GPT-Live-1.2 · 2026-12-18', status: '官方文档案例',
    applies: '适用于可访问 GPT-Live-1.2 且使用 WebRTC 的浏览器应用。语音片段转交适用于启用该选项、且后端模型支持音频输入的 Responses 委托。',
    evidence: '已核对模型、WebRTC 和后端委托官方文档。摄像头实际传输、残留画面时长、语音质量、项目资格和账单仍需按环境验收。',
    sections: [
      { title: '摄像头开关与语音连接分别处理', body: '用 gpt-live-1.2，并在 WebRTC 初始 offer 中协商发送视频和 H.264。用户主动选择共享后再请求摄像头权限。停止共享时解除发送轨道并停止本地轨道，保留麦克风。界面标记当前画面不可用，设备报修仍可用语音和人工接管。', refs: ['openai-live-12-model', 'openai-live-webrtc-video'] },
      { title: '停止发送新帧之后，旧画面仍可能被使用', body: '关闭摄像头会停止新帧。此前画面仍是会话历史，官方文档也指出关闭后的短时间内，最近缓冲帧仍可能转交 Responses 后端。业务若要求严格限制后续传递，应从接入时选择应用自行组装上下文的委托方式，并逐步验证哪些内容发往哪里。', refs: ['openai-live-webrtc-video', 'openai-live-delegation-media'] },
      { title: '委托后端和会话各有准备状态', body: 'Responses 委托的 include_input_audio 默认关闭。创建时打开后，每次请求可附最新用户回合末尾最多 15 秒的可用音频和转录，改动该选项需新会话。session.started 之后仍需处理 responses_validation_failed。对报修单写入，在应用检查授权和用户确认，依据业务回执显示结果。', refs: ['openai-live-delegation-media', 'idempotent'] },
    ],
    exercise: '用合成画面和音频做接入验收。覆盖拒绝摄像头、关闭后继续语音、委托配置错误和只读降级。记录共享前后发送字节、事件与后端实际收到的字段，并比较总费用和任务完成率。',
    related: ['07', '18', '23'],
    interview: {
      title: '视频客服关掉摄像头后，怎样确保旧画面不会被当作当前事实？',
      answer: ['停本地视频轨道并解除 WebRTC 发送，保留音频。让界面和 Agent 知道当前无画面。', '历史与缓冲可能保留。按业务要求选择上下文控制方式，验证委托端收到哪些数据。', '后端配置异步验证。写操作继续走授权、确认和幂等回执，摄像头失败时留有语音和人工路径。'],
      followup: '怎样用合成画面和音频验证停止共享、委托输入、配置失败和最终工单回执？',
      rubric: ['区分采集、传输与历史', '说清委托适用条件', '提出可复现的业务验收'],
    },
  },
  {
    id: 'sdk-mcp-session-renewal', lesson: '26',
    title: 'MCP 会话失效后续连，先核对已发工具调用',
    version: 'OpenAI Agents SDK Python v0.28.0', status: '固定版本案例',
    applies: '使用 MCPServerStreamableHttp 且会话 ID 由服务端下发。renew_expired_session 默认关闭，调用方自行提供的会话 ID 不在续期范围。',
    evidence: 'Python 3.10、SDK 0.28.0、MCP 2.3.0。用真实客户端连接进程内 HTTP 替身运行发行版的续期测试，72 通过、11 跳过。未接入生产工具服务。',
    sections: [
      { title: '为后续操作建立新会话，保留本次失败结果', body: '启用 renew_expired_session 后，带服务端签发会话 ID 的请求遇到会话失效时，SDK 先把失败交回调用方。等在途请求完成，后续操作建立新会话，刷新工具发现。新会话可能丢失原会话的服务端状态，因此恢复业务前要核对工具定义和上下文。', refs: ['sdk-028-release', 'sdk-028-mcp-renewal'] },
      { title: '404 时也可能已有写入回执', body: '进程内测试让服务先登记合成工单写入，再返回 404。SDK 不悄悄重发调用，下一次操作重新建连。企业应用应保存稳定业务请求号，先查工单回执。必须重试时使用服务端支持的同一幂等键，并对工具和参数重新做权限检查。', refs: ['sdk-028-mcp-renewal-tests', 'idempotent'] },
    ],
    exercise: '用合成工具计数器验证过期前、写入后返回 404、下一次查询重建会话三步。分别记录 HTTP 请求次数、已写记录、工具目录变化和业务恢复结果。',
    related: ['05', '16', '18', '31'],
    interview: {
      title: 'MCP 工单工具返回 404 后 SDK 可以续连，应用如何避免重复建单？',
      answer: ['先判断是否为服务端签发的 Streamable HTTP 会话过期，并核对 SDK 版本与续期开关。', '把失败写操作标为结果待核对，并按稳定请求号查回执。保留未结束的业务记录，重新执行前核对权限、参数和幂等条件。', '用新会话重新获取工具列表。用会先写入再返回 404 的替身测实际调用和记录次数。'],
      followup: '如果两个并发请求同时看到失效，又有一个工单写入成功，你会保存哪些证据来安全续跑？',
      rubric: ['说清 SDK 的续期范围', '核对真实写入回执', '覆盖并发及工具目录变化'],
    },
  },
  {
    id: 'codex-alpha7-mcp-output-rules', lesson: '28',
    title: '预览版 MCP 输出验证失败时，核对工具有没有执行',
    version: 'OpenAI Agents SDK Python v1.0.0-alpha.7', status: '预览版',
    applies: '限此版本 Codex MCP 适配器 mcp_tools() 从工具目录读取的输出模式。所声明的成功输出适用于 envelope 与 mcp 两种格式。Classic MCP 保留自己的验证路径。',
    evidence: '用官方原生 wheel 和固定发行测试验证成功输出、超限、缺失及不符合结构的路径。测试服务和数据在进程内运行。',
    sections: [
      { title: '发现工具时检查应用支持的输出模式', body: '适配器在发现工具时保存模式快照。模式更新后重新发现工具。远程引用和某些关键字不属于这个预览版本支持的子集。联调时把工具版本、模式和样例一起固定。', refs: ['sdk-alpha7-release', 'sdk-alpha7-mcp-output-source'] },
      { title: '大小检查可能先于转换和结构校验', body: '设置 output_transform 时，原始输出须先满足 max_output_chars，再校验成功结果的 structuredContent，最后才进入转换。没设置转换时，适配器先检查最终编码大小。MCP v2 可区分缺失字段与合法的显式 null，是否允许 null 取决于输出模式。isError=true 的结果跳过这项结构检查。', refs: ['sdk-alpha7-release', 'sdk-alpha7-mcp-output-source'] },
      { title: '保留工具效果与输出验证两个状态', body: '把项目中的“执行效果已核对”与“适配器输出通过”分别记录。工具可能已完成写入，此时输出过大或不符要求。先查业务系统回执，再按幂等条件决定重试。结果大时优先在服务端分页，另外设置传输读取上限。', refs: ['sdk-alpha7-release', 'idempotent'] },
    ],
    exercise: '让替身分别返回合法结构、类型不符、缺失字段、显式 null 和超长结果。用计数器记录工具执行、验证和转换顺序，再设计同一请求号对应的业务回执查询。',
    related: ['04', '05', '16'],
    interview: {
      title: 'Codex 预览版的 MCP 结果超限，为什么 output_transform 没有机会缩小它？',
      answer: ['指定 alpha.7 和 Codex MCP 适配器的适用范围，说明有转换时原始结果先过大小检查。', '核对成功结果的 structuredContent、缺失与显式 null，分别测试合法、超限及结构不符。用服务端分页减少原始结果。', '按业务请求号核对已经发生的写入，再按幂等和权限规则决定是否重试。'],
      followup: '如果工具更新了输出模式，你怎样证明应用使用的是新目录快照，且旧结果没有在恢复后重复写入？',
      rubric: ['指出预览版和执行顺序', '覆盖合法、缺失及超限输入', '核对实际副作用'],
    },
  },
];
