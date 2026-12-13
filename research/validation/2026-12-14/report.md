# 2026-12-14 课程补充验证记录

本期更新第 08、15、21、31 课及对应的原创面试题。固定来源、版本和 SHA-256 见[新增来源登记](https://agent-fieldguide-shz-261112.sunhongzhi2025.chatgpt.site/downloads/verified-updates-2026-12-14.json)。

| 课程 | 结论与实测 | 仍需验证 |
| --- | --- | --- |
| 08 LangGraph 事件流 | 1.3.3 的本地同步与异步 v3 入口给出弃用警告。v2 同步与异步分别得到同样的 custom 进度和 updates 状态。0.4.17 的两个 Python SDK 客户端构造 v3 线程流时发出弃用警告 | 部署端事件、子图路径、重连、取消和已经开始的写入 |
| 15 持续推理预览版 | 仅核对 OpenAI 官方案例和文档。GPT-6.3 Astra 的 Responses API Beta 使用 24 小时窗口、托管 clock、专门的时间和截止状态。应用仍分别管理业务时限和副作用 | 真实模型质量、耗时、费用、数据保留和账号资格 |
| 21 Promptfoo 评委 | 执行 0.128.0 标签的评测步骤方法和评委解析代码。用 Python JSON 回传切换测试级 ID，保留旧的嵌套断言并新增类型化断言。三处引用都绑定到预期的合成实例 | 完整 CLI、实际模型评委、数据库恢复和长期评测稳定性 |
| 31 Dify 升级 | 按正式版升级说明核对三类服务的密钥来源和版本要求 | 真实环境的配置、换密钥和业务恢复 |

## LangGraph 迁移复现

北京时间 12 月 12 日 07:53:01 合入 LangGraph v3 弃用改动，08:30:23 发布 1.3.3。Python SDK 的 v3 线程流在 07:54:15 合入弃用，08:27:42 发布 0.4.17。本地运行无模型、无服务端。SDK 流对象只构造，未打开网络连接。[LangGraph 发行说明](https://github.com/langchain-ai/langgraph/releases/tag/1.3.3) · [SDK 发行说明](https://github.com/langchain-ai/langgraph/releases/tag/sdk%3D%3D0.4.17) · [迁移指南](https://docs.langchain.com/oss/python/migrate/event-streaming.md)

```sh
uv venv --python 3.13 /tmp/fieldguide-stream
uv pip install --python /tmp/fieldguide-stream/bin/python langgraph==1.3.3 langgraph-sdk==0.4.17
/tmp/fieldguide-stream/bin/python examples/contracts/verify_graph_v3_migration.py
```

## 持续推理的预览版场景

官方 12 月 11 日公告标注 Beta。现有课程示例只讲述官方线路及应用验收办法。选一项可独立验证的排班任务，对固定推理强度与预览版使用同样的输入、校验器和费用报告。验收时分别记录业务允许时长、模型窗口、工具执行时间、结果状态和真实费用。业务操作要保留可查证的外部回执。[更新记录](https://developers.openai.com/api/docs/changelog.md) · [持续推理指南](https://developers.openai.com/api/docs/guides/persistent-reasoning.md) · [后台模式指南](https://developers.openai.com/api/docs/guides/background.md)

## Promptfoo 评委解析复现

修复于北京时间 12 月 7 日 14:16 合入，0.128.0 于 12 月 13 日 15:33:50 发行。以下命令使用仓库的 TypeScript 和 Python 3，只提取固定源码中的相关方法。Python 进程真实做 JSON 往返。注入的测试替身接收引擎即将传给评测器的参数，以此核对实际绑定的对象。未运行 Promptfoo 完整 CLI 或持久化评测恢复。[发行说明](https://github.com/promptfoo/promptfoo/releases/tag/0.128.0) · [固定评测引擎](https://github.com/promptfoo/promptfoo/blob/b6605ddad940b7768fcfae9a18258ca550fbaf2a/src/evaluator/engine.ts)

从固定提交 `b6605ddad940b7768fcfae9a18258ca550fbaf2a` 下载三份文件并放在同一目录。复现输出包含实际读入文件的 SHA-256。

| 源码路径 | 本地文件名 |
| --- | --- |
| `src/evaluator/engine.ts` | `promptfoo-0128-engine.txt` |
| `src/util/gradingProvider.ts` | `promptfoo-0128-grading.txt` |
| `src/types/providers.ts` | `promptfoo-0128-types.txt` |

```sh
node examples/contracts/verify_promptfoo_grader_hook.mjs /tmp/fieldguide-promptfoo-source
```

## Dify 官方升级说明

Dify 1.21.0 于北京时间 12 月 11 日 15:49:12 正式发行。升级清单列出 agent_backend、api 和 worker 的凭据对应关系。先在隔离测试部署使用合成工作流，核对配置引用、服务生效状态、端到端回执与回滚。这里仅核对发表的一手资料。[官方发行及升级说明](https://github.com/langgenius/dify/releases/tag/1.21.0)
