# 2026-12-17 课程补充验证记录

本期更新第 16、20、22、27、31 课及对应原创面试题。[本期来源登记](https://agent-fieldguide-shz-261112.sunhongzhi2025.chatgpt.site/downloads/verified-updates-2026-12-17.json)保留版本、来源和固定源码哈希。

| 课程 | 核验结果 | 仍需验证 |
| --- | --- | --- |
| 16 工具结果恢复 | Microsoft Agent Framework Core 1.28.0。合成工具结束后让模型报错，序列化并恢复同一会话，流式和非流式均保持调用与结果配对，工具计数均为一 | 真实服务端历史、外部写结果未知、存储与进程故障 |
| 20 任务超时 | LangGraph 1.3.4。同步调用有弃用提示，节点结束后抛出 TimeoutError。可取消的合成异步节点先收到取消信号，再由调用方收到 TimeoutError | 真实 HTTP 客户端、线程、数据库及外部副作用 |
| 22 托管评估预览版 | 官方公告与事件 schema 列出评估目标、修订上限、判定和使用量 | Beta 账户、真实修订效果、成本与人工评判一致性 |
| 27 自助微调停用 | 核对 2026 年 12 月 15 日停用规则、可访问模型、基础模型时间及历史文件范围 | 目标项目的真实文件与模型可用性 |
| 31 组织 Webhook | 官方 schema 区分已完成的测试请求和接收端 HTTP 状态。后台业务回执在应用内核对 | 组织事件权限、实际事件投递和业务恢复 |

1.28.0 的工具结果修复于北京时间 12 月 16 日 02:39:34 合入，03:38:35 发行。LangGraph 同步超时弃用改动于北京时间 12 月 17 日 00:44:24 合入，01:53:02 随 1.3.4 发行。[Microsoft 发行说明](https://github.com/microsoft/agent-framework/releases/tag/python-1.28.0) · [LangGraph 发行说明](https://github.com/langchain-ai/langgraph/releases/tag/1.3.4)

## 本地复现

从 GitHub 仓库根目录执行。测试无需真实账号、模型或下游系统。

```sh
uv venv --python 3.13 /tmp/fieldguide-maf-128
uv pip install --python /tmp/fieldguide-maf-128/bin/python agent-framework-core==1.28.0
/tmp/fieldguide-maf-128/bin/python examples/contracts/verify_maf_tool_recovery.py

uv venv --python 3.13 /tmp/fieldguide-graph-134
uv pip install --python /tmp/fieldguide-graph-134/bin/python langgraph==1.3.4 langgraph-checkpoint==4.4.1
/tmp/fieldguide-graph-134/bin/python examples/contracts/verify_graph_step_timeout.py
```

工具恢复样例记录同一 call_id 对应的调用和回执。模型替身在工具首次返回后抛出错误，下一次运行从 JSON 重建会话。超时样例记录节点和调用方的状态顺序，按可取消的异步代码执行。应用实际接入时使用测试数据查业务回执、数据库提交和错误后的任务恢复。

## 官方文档案例

OpenAI 于 12 月 14 日公告托管 Agents API 的 outcome 评估预览。用可独立验收的合成任务比较评估结果和人工判分，单独观察修订次数、延迟和总费用。12 月 15 日公告同时明确自助微调停用与组织级 Webhook 测试的回执解释。[更新记录](https://developers.openai.com/api/docs/changelog.md) · [微调停用说明](https://developers.openai.com/api/docs/deprecations.md) · [组织 Webhook 测试接口](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/webhooks/methods/test)
