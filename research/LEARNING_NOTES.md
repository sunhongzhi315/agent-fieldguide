# Agent 业务开发：研究与学习笔记

研究日期：2026-11-12（Asia/Shanghai）。面向能从事后端业务开发、希望转入 Agent 应用开发的学习者；零基础先补 Python、HTTP、数据库。主线使用 Python，概念可迁移到 TypeScript、Java 或 .NET。本文是对一手资料的归纳和课程设计，不代表作者已穷尽整个研究领域。

后续对话使用方法：先按主题找到本笔记及课程条目，再读取相应来源。涉及 SDK 接口、模型、价格、配额、许可证、协议版本时重新检查官方资料。证据登记见 [source-audit.json](source-audit.json)，仓库固定提交见 [repositories.json](repositories.json)。

## 研究方法与证据强度

1. 定义能力问题：需要解释机制、作出取舍、实现边界、证明结果。不能用“知道框架名字”代替掌握。
2. 资料优先级：协议/官方文档与源码用于接口语义；原始论文用于研究结论；厂商工程文章用于案例经验。厂商的一次实验不能推出行业通用收益。
3. GitHub 项目检查 README、许可证和固定提交；对 Agents SDK、LangGraph、smolagents 额外阅读关键源码。没有声称运行过全部项目或付费云端例子。
4. 核验分两层：链接能获取正文；正文确实支持对应结论。保留最终 URL、HTTP 状态、正文摘要与获取哈希；正文缓存只在本地，不随网站分发。
5. 教材里的工单、租户、文档和评测数字均为原创练习数据，不能当作真实公司案例、性能成绩或行业标准。

## 01. 先判断业务是否需要 Agent

工作流的关键路径由代码规定；Agent 允许模型根据观察选择下一步工具。二者可以组合。明确步骤的审批流程适合工作流；开放式调查更可能需要动态决策。先建立单次调用或单 Agent 基线，只有评测发现收益才增加复杂度。[Anthropic 架构文章](https://www.anthropic.com/research/building-effective-agents)、[Hugging Face 定义](https://huggingface.co/learn/agents-course/unit1/what-are-agents)

定义业务成功时写清楚最终系统状态，例如“在当前租户下创建一张经批准的工单并给出真实编号”，而不只是“回复很像客服”。把允许动作、不可接受错误、接管条件、成本和延迟放进产品验收。后者是本文基于工程资料设计的练习方法。[评测设计](https://developers.openai.com/api/docs/guides/evaluation-best-practices)

## 02. 模型基础要学到能解释工程影响

Transformer 原论文提出基于注意力的序列建模架构；今天的产品细节不能只由这篇论文推断。学习 token、上下文长度、输出预算、embedding、推理与训练的区别即可开始应用开发；不需要先从头训练大模型。token 不是固定一个汉字或一个单词，应使用目标模型的 tokenizer/实际 usage 测量。[Transformer](https://arxiv.org/abs/1706.03762)、[Tokenizer 课程](https://huggingface.co/learn/llm-course/chapter2/4)

结构化输出约束格式，不证明事实、权限或业务状态正确。处理拒绝、截断、无输出和校验失败；业务端仍检查对象权限和字段语义。提示词应明确职责、输入边界、示例和输出条件，并作为版本化配置参加回归。[结构化输出](https://developers.openai.com/api/docs/guides/structured-outputs)、[提示工程](https://developers.openai.com/api/docs/guides/prompt-engineering)

Python 应掌握 async/await、取消、超时和受控并发；异步主要帮助等待 I/O，CPU 密集解析/推理应隔离到合适工作进程或服务。不能在异步 HTTP 路由中随意运行阻塞调用。[Python asyncio](https://docs.python.org/3/library/asyncio-task.html)、[FastAPI 并发](https://fastapi.tiangolo.com/async/)

## 03. 工具调用是协议，也是权限边界

模型返回工具名和参数，由应用执行函数并回传观察，再继续模型调用。保存调用 ID 与结果对应关系，兼容多项输出、多个工具、未完成轮次和最终响应。不要把“模型输出了一段 JSON”当成工具执行成功。[Function calling](https://developers.openai.com/api/docs/guides/function-calling)、[SDK 运行循环](https://openai.github.io/openai-agents-python/running_agents/)

工具契约包含参数 schema、业务前置条件、错误类型、副作用和重试含义。JSON Schema/类型系统无法替代对象授权。租户、调用人、角色来自服务器验证的上下文；模型只提出目标对象。金额、SQL 和 shell 更需要专用有限能力工具。代码示例默认只读优先。[Pydantic](https://docs.pydantic.dev/latest/concepts/models/)、[BOLA](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)、[Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)

为整个任务设置步数、耗时、token 和并发上限。超时意味着结果可能未知，尤其不能盲目重试写操作。幂等键需要绑定调用主体和同一业务意图；不同 payload 复用同一个键应报冲突。生产还需处理并发唯一约束、外部系统状态核对和事务边界。[AWS 幂等 API](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)、[限流](https://developers.openai.com/api/docs/guides/rate-limits)

## 04. RAG 是数据管道与证据管道

RAG 将检索到的外部内容作为生成依据；并不自动保证答案真实。原论文是特定模型与训练设计的研究，现代业务管道是对检索增强思想的工程应用。[RAG 论文](https://arxiv.org/abs/2005.11401)

入库时保存文档 ID、版本、生效时间、来源位置、租户与 ACL。切分保留标题和语义边界，清理页眉/重复文本，建立删除与更新流程。chunk 大小和 overlap 是待评测参数，不存在适合一切业务的固定值。引用必须指向实际被检索的片段，权限过滤须在检索与读原文时都成立。[检索文档](https://developers.openai.com/api/docs/guides/retrieval)、[对象授权](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)

稠密检索适合语义相似，关键词检索保留编号/术语；混合检索和重排是候选优化。RRF 融合的是排名，不应直接相加不同检索器的原始分数。相似度不是“事实正确概率”，阈值应在自己的数据上验证。[Embedding](https://developers.openai.com/api/docs/guides/embeddings)、[Qdrant 混合检索](https://qdrant.tech/documentation/concepts/hybrid-queries/)

拆开评测召回、排序、回答忠实度与业务正确性。Ragas 的 Context Precision 有具体排名定义，不能与简单 Precision@k 混称；Faithfulness 检查声明是否由上下文支持，错误文档也可能得到高忠实度。需要人工核准的参考答案、日期条件和权限样本。[Context Precision](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/)、[Faithfulness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/)

## 05. 上下文、记忆和持久化要分开

上下文是本次模型可见输入；会话历史是可持久化记录；长期记忆是跨会话保存并受权限管理的事实或偏好。状态还包括当前任务、工具回执和审批。存进数据库不代表已经放进模型上下文。[上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)、[LangGraph 记忆](https://docs.langchain.com/oss/python/langgraph/memory)

压缩摘要保留目标、约束、确认过的事实、未决事项和来源引用；原始记录保留可追溯位置。给用户偏好加来源、时间、有效范围和删除能力，避免把一次任务要求永久记住。Lost in the Middle 证明其研究模型对位置敏感，不能据此宣称所有新模型均固定具有同一衰减曲线。[长上下文论文](https://arxiv.org/abs/2307.03172)

LangGraph 的 checkpointer 保存 thread 内图状态，store 保存跨 thread 的应用数据。checkpoint 不是外部副作用恰好一次的保证；恢复/重放可能再次执行节点。interrupt 恢复从节点开头运行，审批前副作用需要幂等，审批后也要防“写入成功但 checkpoint 前失败”。[持久化](https://docs.langchain.com/oss/python/langgraph/persistence)、[中断](https://docs.langchain.com/oss/python/langgraph/interrupts)

## 06. 企业权限与提示注入

外部文档、网页和工具返回值都可能夹带指令。提示词隔离、检测和内容过滤只是多层措施的一部分；工具端的权限、动作白名单、参数校验、出站限制和审批才能限制影响范围。不能声称一个关键词过滤器“解决了提示注入”。[OWASP Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)

多租户授权覆盖对象、检索、缓存、历史、向量库、后台任务和日志。PostgreSQL RLS 可增加数据库约束，但超级用户、BYPASSRLS 和通常情况下的表所有者会绕过它；应测试真实应用角色。[PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

审批必须绑定目标、参数、调用身份、意图版本和过期时间，改参后重新审批。SDK guardrail 的触发边界要读文档：不能假设每次 handoff 或每个工具都自动执行所有输入/输出 guardrail。[SDK guardrails](https://openai.github.io/openai-agents-python/guardrails/)、[SDK 工具](https://openai.github.io/openai-agents-python/tools/)

## 07. 评测与生产运行

数据集覆盖正常、边界、拒答、越权、注入、超时和用户改意图。分开开发集与保留测试集，记录模型、提示词、工具、索引版本。确定性断言检查真实动作与最终状态；LLM 评委用于有明确标准的语义判断，并与人工标签校准。小样本成功不能推出上线成功率。[评测最佳实践](https://developers.openai.com/api/docs/guides/evaluation-best-practices)、[Promptfoo 配置](https://www.promptfoo.dev/docs/configuration/guide/)

追踪 task/trace ID、工具参数摘要、检索片段 ID、审批和执行回执、耗时与 usage；对敏感字段脱敏并限制保留。Agents SDK tracing 默认可能包含输入输出，部署前明确配置。OpenTelemetry GenAI 约定已迁入独立仓库，字段应以固定版本为准。[SDK tracing](https://openai.github.io/openai-agents-python/tracing/)、[OTel 当前仓库](https://github.com/open-telemetry/semantic-conventions-genai)、[Langfuse](https://langfuse.com/docs/observability/overview)

限流重试考虑 Retry-After、抖动、总 deadline 和 SDK 内置重试，避免层层重试放大请求。错误分成可恢复、不可重试和结果未知。延迟区分首个有效反馈、完整完成时间和工具等待。成本按任务所有调用累计，不能只看最后一句回复。[Rate limits](https://developers.openai.com/api/docs/guides/rate-limits)、[Latency](https://developers.openai.com/api/docs/guides/latency-optimization)

提示缓存主要复用相同前缀的处理状态，语义相近不等于命中；缓存行为和计费随模型变化。数据保留、不训练、store 参数与 ZDR 是不同问题，不要互相替代；上线前按端点、功能、区域和第三方工具核实。[Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)、[Data controls](https://developers.openai.com/api/docs/guides/your-data)

## 08. 高阶选型

多 Agent 可用 manager + agent-as-tool，或转交控制权的 handoff。适合独立子任务、权限隔离与可并行搜索；共享可变状态和强依赖会增加协调复杂度。Anthropic 的多 Agent 文章是其特定研究系统经验，文中的增益和 token 倍数不能照搬成承诺。[SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)、[多 Agent 案例](https://www.anthropic.com/research/multi-agent-research-system)

MCP 是上下文和工具互通协议，不是模型、记忆系统或自动授权机制。本次核对的规范版本为 2026-07-28。区分 host/client/server、tools/resources/prompts、STDIO 与 Streamable HTTP。HTTP 授权适用范围与本地 STDIO 凭据处理不同；工具注解不能自动视为可信。禁止把任意上游 token 原样透传下游。[架构](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)、[授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)、[安全](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices)

优化顺序是本文建议：先确定失败类别，再比较提示、数据/检索、工具设计、模型与微调。LoRA 通过低秩增量减少需要训练的参数，不能保证业务质量提升，也不能替代及时、可授权的数据源。[PEFT LoRA](https://huggingface.co/docs/peft/main/en/conceptual_guides/lora)

## 09. GitHub 项目的学习顺序与限制

以下为面向本课程目标的选用建议，不是流行度排名；许可证以固定提交中的原文为准。

| 顺序 | 项目 | 学什么 | 要自己补什么 |
|---|---|---|---|
| 1 | [Microsoft 初学者课程](https://github.com/microsoft/ai-agents-for-beginners) | 概念、工具、RAG、规划的练习组织 | 当前示例使用 MAF/Foundry，部分需要 Azure 账户；不能说运行全部免费 |
| 2 | [Hugging Face Agents Course](https://github.com/huggingface/agents-course) | action-observation 循环和基准任务 | 课程/基准通过不等于业务授权和运维验收 |
| 3 | [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) | Runner、工具、handoff、guardrail、session 与 tracing | 领域权限、幂等、审批存储和数据合规仍由应用实现 |
| 4 | [smolagents](https://github.com/huggingface/smolagents) | 阅读紧凑的多步 Agent 源码 | 生成代码运行要考虑沙箱、网络与文件权限 |
| 5 | [LangGraph](https://github.com/langchain-ai/langgraph) | 显式状态图、checkpoint、中断和恢复 | 外部副作用、并发和业务事务 |
| 6 | [LlamaIndex](https://github.com/run-llama/llama_index) | 数据接入与 RAG 抽象 | 当前 README 说明团队重心转向解析与基准，框架仍作为开放工具提供；单独核实云产品与连接器 |
| 7 | [Dify](https://github.com/langgenius/dify) | 可视化业务流程、知识库与应用交互 | 附加许可证限制，尤其多租户与前端标识；不应写成原样 Apache-2.0 |
| 8 | [Langfuse](https://github.com/langfuse/langfuse) | trace、数据集与评测操作界面 | 社区目录 MIT，ee 目录另有许可证；确认自托管依赖和数据保留 |
| 9 | [Promptfoo](https://github.com/promptfoo/promptfoo) | 配置化评测、断言和 CI 集成 | 模型 API 可能收费，数据会按所配置 provider 发送；本地 CLI 不代表所有数据离线 |
| 10 | [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) | Python/.NET 编排与托管样例 | 区分框架能力与 Microsoft 云服务所需账户/费用 |

源码阅读证据：阅读了 Agents SDK `src/agents/run.py`、`src/agents/tool.py`；LangGraph `libs/langgraph/langgraph/types.py` 与 `pregel/main.py` 的相关声明和运行入口；smolagents `src/smolagents/agents.py` 的 MultiStepAgent 与步数控制。只描述已阅读的范围，不声称审计了完整代码库。

## 10. 学会的判定与开始建站的条件

学习者可分四级：能解释概念 → 能在受控条件实现 → 能在故障条件验证 → 能提交可复现证据并解释取舍。“完成阅读”只属于第一步。练习量、建议时长和通过线均为课程设计，不是假称通用行业标准。

本次开始建站前的检查：

- 已覆盖基础、工具、RAG、上下文/持久化、权限/安全、评测/运维、多 Agent/MCP 和求职作品。
- 已形成上述笔记、来源记录、10 个仓库的提交与许可证记录。
- 已用离线 Python/SQLite 示例检查 9 项边界：未审拒写、重复去重、重启回执、变更失效、过期失效、租户隔离、键意图冲突、步数终止、call_id 对应。测试通过。
- 已区分论文结论、官方 API 语义、厂商经验和原创教学建议；修正了迁移文档与 404 地址。
- 可以开始建设课程呈现与练习界面。真实模型质量、负载与生产 SLO 尚未验证，不在这个静态教材网站中冒充完成。

## 11. 待持续验证的问题

目标公司使用的模型、数据驻留和部署平台尚未指定；课程提供供应商可替换的设计原则。真实项目应由公司自己的数据和风险偏好决定阈值。模型价格、最新版本、框架默认行为、协议后续修订和许可证变化均需要重新查询。当前记录是研究快照，不是永久有效的事实数据库。
