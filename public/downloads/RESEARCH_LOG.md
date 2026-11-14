# 研究过程与建站门槛

2026-11-12：先定义业务能力矩阵，检索并阅读官方来源，再读取候选仓库 README/许可证/选定源码。先写学习笔记并验证离线示例，之后才开始网页设计与页面实现。

检索范围为 Agent 业务应用工程，不把基础模型预训练、GPU 内核或研究型强化学习作为应用开发前置条件。扩展路线留给模型定制、MCP 和多 Agent。

资料核验中处理的实际问题：

1. 本机 Python 默认 CA 文件缺失，最初获取失败。改用保留证书验证的系统 curl，未关闭 TLS 验证。
2. Anthropic `built-multi-agent-research-system` 返回 404，检索官方站点后改为 `multi-agent-research-system`。
3. LangGraph 原 durable-execution 入口已重定向 Persistence，按当前文档拆分 checkpoint、store、中断与恢复的语义。
4. OpenTelemetry 原 GenAI 页面显示已迁移，使用新的官方独立仓库；网站不再把旧入口标作现行规范正文。
5. Dify 与 Langfuse 的 GitHub SPDX 为 NOASSERTION，实际阅读许可证后分别记录附加条件和 ee 目录例外，不把未知误写为标准许可。

正文笔记见 [LEARNING_NOTES.md](LEARNING_NOTES.md)。原始资料缓存在 `.research-cache/`，已排除发布与提交；外部资料不整篇复制到教材。

建站门槛已在学习笔记第 10 节逐项检查。下一步先写产品设计，再实现课程、实验、项目、面试与来源导航；完成后重新跑全部对外来源检查并做桌面/移动端浏览器验收。
