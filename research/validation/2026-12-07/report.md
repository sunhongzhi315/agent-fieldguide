# 2026-12-07 课程补充验证记录

本期从 11 月 15 日至 12 月 4 日的巡检中选出可以形成验收练习的发现，合并成 10 个课程案例和对应的原创面试追问。原始课程编号和历史版报告保留。版本、适用条件、结论及证据链接见[本期来源登记](https://agent-fieldguide-shz-261112.sunhongzhi2025.chatgpt.site/downloads/verified-updates-2026-12-07.json)。

| 课程 | 补充内容 | 核验范围 |
| --- | --- | --- |
| 04 | 严格结构化输出的 schema、线上 JSON 和 Python 类型，GPT-6.2 的工具端点组合 | 0.26.1 列表根的 schema 与解析通过本地测试。实际模型端点基于官方指南 |
| 08 | LangGraph 工具反馈、消息 ID 持久化、Send 与 wrapper 的状态注入差异 | 1.2.25 同步与异步先交付进度，三个内存检查点中的示例输入 ID 一致。1.2.23 调度案例为源码核对 |
| 13 | SQLite 分支复制及派生记忆修订 | 0.26.1 实测未命中不占分支名、只复制目标轮之前的内容。事务并发与记忆整理收益仍待实测 |
| 16 | 工具审批、保存格式、交接检查与输入检查的时序 | 0.26.2 实测两种默认值切换及恢复，保存 1.26 格式。0.26.1 读该快照明确报错。交接及输入拦截范围来自源代码 |
| 18 | 任务级授权、可信恢复和历史公开链接 | 官方示例和 Langfuse 4.88 固定源码。企业权限、套餐和匿名导出依部署验证 |
| 21 | 固定评测运行时、受限公式、配对评测和协议回放 | Promptfoo 固定依赖及文档。Anthropic 评测文章和迁移经验标作厂商案例 |
| 23 | 输出检查缓冲、拒绝时的输入采集和 OTLP 读回 | Langfuse 4.89/4.91、Dify 1.20.0 实现及上游测试说明。完整网关、外部检测和账单待实测 |
| 24 | 平台告警口径和预算设置、重置权限 | 官方告警文档与固定预算服务。账号配额、真实送达及预算角色矩阵待实测 |
| 26 | MCP 弃用与 Dify 企业用户转发 | MCP 规范正文及 Dify 固定合并提交。配套企业身份验证服务和 SSO 待联调 |
| 28 | alpha.3/alpha.4 的入口、指令与迁移条件 | 明确标为预览版。发行说明、固定源码及上游用例已核对，原生运行见下方说明 |

40 条新增来源在 TLS、正文和固定文件核对后均可访问。全站 165 个外链经过重试全部通过；首次五条旧链接的 TLS 错误已恢复。站点 18 项既有测试通过。Chrome DevTools 检查首页入口、课程链接及 390 像素宽度的面试答案展开。

## 本地复现

使用 ARM64 macOS 与 CPython 3.13.3，模型由脚本替代，SDK tracing 关闭。会话只写本地临时 SQLite。每个环境单独固定要比较的版本。以下命令从公开仓库根目录运行。

```sh
uv venv --python 3.13 /tmp/fieldguide-sdk-new
uv pip install --python /tmp/fieldguide-sdk-new/bin/python openai-agents==0.26.2 langgraph==1.2.25
/tmp/fieldguide-sdk-new/bin/python examples/contracts/verify_december_sdk.py current --checkpoint /tmp/fieldguide-sample-state.json
/tmp/fieldguide-sdk-new/bin/python examples/contracts/verify_december_graph.py

uv venv --python 3.13 /tmp/fieldguide-sdk-old
uv pip install --python /tmp/fieldguide-sdk-old/bin/python openai-agents==0.26.1
/tmp/fieldguide-sdk-old/bin/python examples/contracts/verify_december_sdk.py previous --checkpoint /tmp/fieldguide-sample-state.json
```

0.26.2 保存再恢复时，在一组数据中只执行 C，另一组只执行 A、B。工具输出保留明确拒绝理由。普通运行亦写出 1.26，0.26.1 在加载时拒绝该格式。这个用例只覆盖合成函数工具和可信本地快照。LangGraph 用内存存储观察同步、异步事件，证明进度先于工具返回。换用真实持久化器或部署到浏览器时需要另验。

alpha.4 原生 wheel 下载受连接中断影响。预览案例以发行标签、固定实现和上游测试为证据，运行时回归保留为练习。真实模型质量、企业 SSO、完整网关部署、生产负载、账号额度与账单未实测。

## 尚待单独验证的旧候选

已实现的是上表列出的内容。早期预览版（alpha.8、alpha.2）的原生审批和检查点执行验证、MAF 已弃用记忆接口迁移、子图独立 thread 流事件、Promptfoo 代码扫描子功能、Langfuse 组织级预算与协议方言的完整兼容测试，仍保留在维护记录。它们分别依赖固定的版本、存储或部署条件。当前教材原有固定案例及来源快照继续按各自版本引用。

## 当晚巡检补充

第 31 课新增组织级密钥创建与服务层治理案例，并加入对应原创面试追问。OpenAI 的更新记录标注发布于 12 月 4 日，页面未给精确发布时间。接口字段、适用范围及独立的 Admin API 凭据已核对。来源见[更新记录](https://developers.openai.com/api/docs/changelog.md)、[密钥创建设置](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/api_key_settings/methods/update)及[服务层设置](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/service_tier_settings/methods/update)。

课堂练习使用合成组织和项目。真实功能资格、权限、已有密钥状态与实际服务层待所在组织验证。此次核验未执行组织写入。
