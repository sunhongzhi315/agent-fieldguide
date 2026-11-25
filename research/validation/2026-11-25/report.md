# 三项 Agent 课程补充的验证记录

验证日期：2026-11-25（Asia/Shanghai）。结果用于第 28、15、24 课及对应原创面试追问。课程原始研究快照仍为 2026-11-12。

## 结论和覆盖范围

| 项目与固定版本 | 本地实际执行结果 | 可以确认 | 未被这些结果证明 |
| --- | --- | --- | --- |
| Agents SDK `v1.0.0-alpha.1`，提交 `87e8f533c3b457fe632a5eb38ac42590d7f4d9fc` | 82 项上游定向测试通过；官方原生 wheel 集成校验通过 | SDK 工具执行、事件和能力拒绝合同；真实 Runner/Codex Core 经本地模拟模型服务完成 SDK 审批、JSON 状态恢复、流式输出、取消及复用 | 真实模型质量、账号配额、生产执行权限、旧 alpha.8 业务快照迁移、原生审批的实际环境 |
| LangGraph `1.2.23` 对照 `1.2.24` | 同样四个用例在旧版重现问题，在新版全部通过 | 实验性 reducer 的清空、分批归并、None 检查点及本地快照重放 | 所有消息通道都曾有同一问题；生产持久化器、进程崩溃恢复及历史数据删除 |
| Langfuse `v4.83.0`，提交 `fe82bdc24d3bbaac919b20d8fe8708920a9a81a8` | 11 项 TypeScript 函数用例、7 项上游 Rust 预算单元测试通过 | 默认回退、不同周期自身预算覆盖、计数主体 ID、Cloud/自托管模式、页面开关、UTC 窗口、计费及计数服务熔断 fixture | 完整 gateway/web/worker/Redis/Postgres 集成、生产权限、并发超额量及真实账单 |

这是按固定版本验证的工程合同。**CodexProvider 仍是预览版；函数测试和模拟模型服务不等于真实模型或生产验收。** 本次没有读取用户 API Key 或使用真实模型服务。

## Agents SDK：真实原生运行时，模型服务为本地替身

来源：[发行说明](https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.1)、[固定版本合同](https://github.com/openai/openai-agents-python/blob/87e8f533c3b457fe632a5eb38ac42590d7f4d9fc/docs/models/codex.md)、[官方集成校验脚本](https://github.com/openai/openai-agents-python/blob/87e8f533c3b457fe632a5eb38ac42590d7f4d9fc/native/codex/verify_installed.py)。

先在发行提交的源码上执行 `tests/models/test_codex_provider.py` 和 `test_codex_inputs.py`。这 82 项测试使用真实 Python Runner，Core 事件由测试 fixture 提供。结果见 `sdk-unit-run.json`、`sdk-unit.xml` 与 `sdk-unit.txt`。

随后下载适用于 macOS ARM64 的官方 wheel，实际 SHA-256 与发行记录一致：

```text
19a49f51ff30a201252ab1059e7b3ca00ab2b53f9d935ae65c489a6ee3284eba
```

在独立的 ARM64 CPython 3.13.3 虚拟环境安装 wheel，用 `python -I` 执行官方 `native/codex/verify_installed.py`。脚本检查原生模块及其 Codex 修订，隔离用户配置，以本机 HTTP 服务代替模型推理；SDK 工具的审批、JSON 序列化恢复及一次工具执行由真实 SDK 完成。

回执 `sdk-native.json`：版本 `1.0.0a1`，`passed=true`，模拟服务收到 7 个请求，工具执行 1 次，流式输出和“取消一个调用后其他调用继续、provider 可复用”均通过。回执中的 45 tokens 来自合成 usage，**不是实际模型消费或账单**。

原生审批请求导致调用失败、显式模型对象优先级、alpha.8 `SessionState` 与 Runner `RunState` 格式差异，分别按固定文档、实现及发行说明确认。不能把本次 SDK 审批恢复通过，写成原生审批已在用户环境验证。

## LangGraph：先重现，再验证修复

来源：[1.2.24 发行](https://github.com/langchain-ai/langgraph/releases/tag/1.2.24)、[PR #9735](https://github.com/langchain-ai/langgraph/pull/9735)。复现脚本为 `examples/contracts/verify_langgraph.py`。

输入使用合成消息 `old → dropped → RESET → kept`。预期当前结果只剩 `kept`。

| 用例 | 1.2.23 实际结果 | 1.2.24 实际结果 |
| --- | --- | --- |
| 同一批次清空 | 残留 old、dropped | 只剩 kept |
| 分批归并清空 | 残留 old、dropped | 只剩 kept |
| None checkpoint 后重放 | TypeError | 只剩 kept |
| 本地序列化快照恢复及重放 | 残留旧消息 | 当前只剩 kept，另存历史 fixture 仍是 old |

两个环境使用相同依赖版本，只有 LangGraph 包分别固定为 1.2.23 和 1.2.24。Python 为 3.12.3。旧版运行使用 `--expect-bug`，命令成功表示预期的问题被重现，不能把它写成“旧版四项验收通过”。结果见 `langgraph-1.2.23.json` 与 `langgraph-1.2.24.json`。

pickle 仅用于可信的本地合成 fixture；不得用于任意上传输入。此实验没有操作真实用户的历史记录或删除策略。

## Langfuse：分别验证规则函数与预算运行模块

来源：[v4.83.0](https://github.com/langfuse/langfuse/releases/tag/v4.83.0)、[预算运行模块](https://github.com/langfuse/langfuse/blob/fe82bdc24d3bbaac919b20d8fe8708920a9a81a8/ai-gateway/src/spend/mod.rs)。复现脚本为 `examples/contracts/verify_langfuse.mjs`。

TypeScript 用例直接执行标签里的模式、页面和时间窗口模块；使用 TypeScript AST 提取原有 `toResolveSpendLimits` 函数，以只增加导出的方式执行，未另写一套预算选择算法。环境配置与 Decimal 是替身。脚本校验 checkout 的精确提交，输出所用文件的 SHA-256。

11 项用例覆盖：自托管 NONE、Cloud NONE→USAGE、DEV/STAGING 页面开关、无自身预算时的默认值、TOTAL 自身预算替代 MONTHLY 默认值、不同 key 的计数 ID、同用户范围 ID、无规则时不生成限制，以及日/周/月/年边界与 TOTAL。结果见 `langfuse-typescript.json`。

使用标签选择的 Rust 1.98.0 和原有 Cargo.lock，执行 `cargo test --locked spend::`，7 项通过，274 项未纳入此过滤范围。测试包括 UTC 窗口、用户共享计数、计费以及计数服务熔断 fixture；结果见 `langfuse-rust-run.json` 和 `langfuse-rust-tests.txt`。

并发可能超额经固定 Rust 源码明确确认：转发前读计数，响应后累计，不做在途成本预留。本次没有用完整 Redis 网关压测测量超额量；课程保留这个限制。预算修改起点及发布顺序为源码/PR 核实，不能写成本项目已完成上线演练。

测试设计曾修正一项预期：`getCapturingGatewayIngestionModes()` 返回“保存成哪些值时仍会记录”，Cloud 中可以包含存储值 NONE，因为其有效模式被映射为 USAGE。这是测试预期修正，不是上游缺陷。

## 复现入口、来源和证据链

从项目根目录阅读 `examples/contracts/README.md`，使用隔离环境和指定提交。源码、构建依赖与平台条件分别列出。不要将 macOS ARM64 wheel 安装到 Intel Python。

- 证据：实际执行的版本、原有测试、上述 JSON 回执及所用源码哈希。
- 结论：课程补充只写入对应版本能够支持的行为，注明模拟服务、函数提取和未覆盖的生产部分。
- 后续实践：目标公司再验证真实模型、业务权限、实际持久化器、并发与完整基础设施。

14 条新增来源均完成 GET、正文与标题检查，登记见 `new-source-check.json` 及 `research/verified-updates.json`。HTTP 可访问与正文支持、代码行为和运行结果是分别核对的证据层级。本轮没有重新将原始研究快照改写为已全部实时核验。
