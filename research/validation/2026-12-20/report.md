# 2026-12-20 Agent 工程手册验证记录

本期更新第 08、26、28 课及三道原创模拟面试题。OpenAI 文档日期沿用原文，GitHub 合入和发行时间转为北京时间。每个案例的适用条件写在课程和题目中。

## 第 08 课 · GPT-Live-1.2 摄像头与后端委托

OpenAI 于 12 月 18 日公告 GPT-Live-1.2 支持在 WebRTC 语音通话中接收视频。官方 WebRTC 例子先协商发送视频，再由用户主动启用。关闭会停止新帧。此前的画面仍可作为历史，近期缓冲还可能被转交给 Responses 后端。应用需要严格控制传递内容时，可选择由应用构造上下文的 client delegation。音频转交另有独立开关和后端音频输入要求。

本项核对了官方文档和相应 API 字段。[发布公告](https://developers.openai.com/api/docs/changelog.md) · [WebRTC 指南](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live#share-video) · [委托指南](https://developers.openai.com/api/docs/guides/live-delegation.md)

接入前用合成画面、音频和只读工具依次验收拒绝相机、开关相机、配置失败、工具超时及人工接管。用实际接收端核对共享终止前后的媒体内容，分别测响应时延、接管率和费用。项目资格、设备与媒体表现及计费本轮仍待验。

## 第 26 课 · Agents SDK v0.28.0 的 MCP 会话续期

续期变更于 12 月 11 日 12:59:01 合入，于 12 月 19 日 01:02:54 随 v0.28.0 发行。使用 Python 3.10.17、openai-agents 0.28.0、MCP 2.3.0，在进程内 HTTP 对端运行上游固定测试，72 通过、11 跳过。用例覆盖过期响应、在途请求、工具清单、调用上下文及合成写入次数。客户端在结果不确定时保留错误，后续操作恢复连接。真实服务端认证、并发规模、业务写入和多实例恢复仍待验。

在固定提交 bc66eb31a815c818e1b5c22a712114dfd0e725a2 的上游工作树，用独立虚拟环境安装 openai-agents 0.28.0、MCP 2.3.0、pytest、pytest-asyncio、pytest-mock 和 inline-snapshot，运行 `python -m pytest -q tests/mcp/test_streamable_http_session_recovery.py`。[发行说明](https://github.com/openai/openai-agents-python/releases/tag/v0.28.0) · [固定测试](https://github.com/openai/openai-agents-python/blob/bc66eb31a815c818e1b5c22a712114dfd0e725a2/tests/mcp/test_streamable_http_session_recovery.py)

## 第 28 课 · Agents SDK alpha.7 预览版的 MCP 输出校验

适配器变更于 12 月 13 日 00:43:09 合入，预览版于 12 月 15 日 02:53:29 发行。适用范围为 Codex MCP 适配器及声明输出模式的成功结果。比较原始结果大小、结构验证、转换及最终编码。对于已写入后才返回异常结果的业务，查询同一请求号的回执后决定是否重试。

已验证官方 macOS ARM64 wheel 的发行 SHA-256。用 Python 3.10.17、MCP 2.3.0 和其中的 Codex MCP 适配器，运行固定提交 cd4bbb420976627d2b9a59a1a35636b148581493 的定向测试。执行 `python -m pytest -q native/codex/tests/test_mcp_tools.py -k test_output_schema`，16 通过、74 未纳入过滤。测试在内存中运行，未启动 Codex CLI 或连接真实模型与企业服务。

[预览发行](https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.7) · [固定实现](https://github.com/openai/openai-agents-python/blob/cd4bbb420976627d2b9a59a1a35636b148581493/src/openai_agents/codex/extensions/mcp.py)

## 引用复核

上轮 203 条外链均重新取得响应，新增八条核对了正文及对应结论。本轮登记合计 211 条链接。52 条核心来源结论和 43 份既有固定原文重新核对，两份新增固定文件留有原文摘要。十份仓库根许可证和 Langfuse 企业许可证正文未变化。
