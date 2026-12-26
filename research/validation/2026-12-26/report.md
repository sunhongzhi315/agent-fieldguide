# 2026-12-26 Agent 工程手册验证记录

本期补充第 15、31 课和两道原创模拟面试题。合入与发行时间均为北京时间。

## 第 15 课 · LangGraph 消息通道迁移

迁移修复于 12 月 19 日 05:23:21 合入，随 1.3.6 于 12 月 23 日 02:54:43 发行。TranscriptChannel 自身标为 Beta，需支持 get_transcript 的 checkpointer。以 Python 3.12.3、合成消息和 InMemorySaver 验证。原有四种通道组合均执行同步及异步测试，另测试空线程后续写入。旧版本组合九项中三项通过、六项失败。新组合九项均通过，自定义检索文本的附加用例也通过。

复现时，从提交 2d0dc8c66c5b11e74e58dbe7fa01a09b28158d26 取出 tests/test_pregel_transcript.py 到独立目录，分别安装 langgraph 1.3.5 与 langgraph-checkpoint 4.4.1、langgraph 1.3.6 与 langgraph-checkpoint 4.4.2，以及 pytest、anyio。运行 `python -m pytest -q -c /dev/null --noconftest test_pregel_transcript.py -k '(keeps_its_messages_when_the_channel_changes or new_thread_whose_first_write) and not trio'`。新版可单独用 `-k saver_receives_the_search_text` 重跑检索文本用例。目标数据库、真实并发恢复、全历史重建与索引覆盖仍待验。

[发行](https://github.com/langchain-ai/langgraph/releases/tag/1.3.6) · [固定用例](https://github.com/langchain-ai/langgraph/blob/2d0dc8c66c5b11e74e58dbe7fa01a09b28158d26/libs/langgraph/tests/test_pregel_transcript.py)

## 第 31 课 · Dify 1.21.1 滚动升级与回滚

旧暂停恢复改动于 12 月 21 日 10:48:30 合入，OpenAPI 改动于同日 19:13:56 合入。1.21.1 于 12 月 25 日 12:20:58 发行。官方升级说明写明 Graphon 0.10.0 会写入 v4 检查点，1.21.0 恢复进程无法读取。升级先排空旧恢复消费者并启新版。回滚保持新版消费者运行，待使用 v4 的任务全部完成后再退出。上线验收要核对实际队列、暂停中的运行、发布应用事件与业务回执。

本项根据发行说明与对应变更核对版本和适用条件。未启动混合版本 Dify 集群。多队列部署、任务再次暂停、旧暂停重放、事件消费与业务数据需在自托管环境验证。

[发行与升级说明](https://github.com/langgenius/dify/releases/tag/1.21.1) · [恢复改动](https://github.com/langgenius/dify/pull/48066) · [OpenAPI 改动](https://github.com/langgenius/dify/pull/49074)

## 引用复核

224 条登记链接取得响应，52 条核心结论复核，48 份既有固定文件哈希一致。新增七条来源，包含两份固定文件。十份上游根许可证和 Langfuse 企业许可证正文无变化。
