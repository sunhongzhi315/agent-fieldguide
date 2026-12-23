# 2026-12-23 Agent 工程手册验证记录

本期补充第 15、20 课和两道原创模拟面试题。下述合入与发行时刻均为北京时间。

## 第 15 课 · 对照写入、应答与恢复

修复于 12 月 21 日 23:23:18 合入，随 OpenAI Agents SDK Python v0.29.0 于 12 月 22 日 05:11:58 发行。适用路径是流式运行首次向 Session 追加输入。保存尚未确认时，RunState 会被标记为不可恢复。合成用例分别让会话在写入前失败、写入后丢回执、等待写入时被取消。前三个用例通过，模型调用数为零。前两条用例也检查了状态序列化后仍拒绝继续。

在提交 853434bcd78ca542363ead8504d20cd56a49d011 的上游工作树，使用 Python 3.10.17 和 openai-agents 0.29.0，运行 `python -m pytest -q tests/test_run_impl_resume_paths.py -k initial_streamed_session_append`。3 项通过，217 项未纳入。替身的会话数据可直接检查。真实存储的写入回执、并发重试和最终一致性仍需验收。

[发行说明](https://github.com/openai/openai-agents-python/releases/tag/v0.29.0) · [合入提交](https://github.com/openai/openai-agents-python/commit/b939078e317553e9a316ce3c1151a53efb17eadb)

## 第 20 课 · Agent 循环预算的预览功能

功能于 12 月 18 日 04:57:11 合入，随 Microsoft Agent Framework Python 1.29.0 于同日 23:29:55 发行。发行包中的 AgentBudget 运行时标为 experimental，教材标记为预览版。计量范围是已完成的循环轮次，应用提供价格规则或回调。测试覆盖初始额度已耗尽、实际用量越线、用量缺失、参与计价的模型、流式超时、非流式在途轮次、已完成审批与子任务用量范围。

在提交 cfb601ed0db8b41c6834a85b1d7062af8f28d528 的上游工作树，使用 Python 3.12.3、agent-framework-core 1.29.0、pytest 和 pytest-asyncio，运行 `python -m pytest -q --asyncio-mode=auto -o asyncio_default_fixture_loop_scope=function python/packages/core/tests/core/test_harness_loop.py -k loop_budget`。61 项通过，125 项未纳入。流式与非流式均使用本地合成数据和模型替身。真实计费、并发额度、外部工具关闭及取消后的业务结果仍需分别核对。

[发行说明](https://github.com/microsoft/agent-framework/releases/tag/python-1.29.0) · [固定用例](https://github.com/microsoft/agent-framework/blob/cfb601ed0db8b41c6834a85b1d7062af8f28d528/python/packages/core/tests/core/test_harness_loop.py)

## 引用复核

217 条已登记链接取得响应。两条 OWASP 链接首次返回浏览器检查页，独立重试取得正文。52 条核心依据复核，45 份既有固定文件哈希一致。Python 的任务取消说明和 OpenAI 限流指南调整了措辞，课程的取消与有界重试建议仍有正文支持。六条新增来源含三份固定源码或设计文件。
