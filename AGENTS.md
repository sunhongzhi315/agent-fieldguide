# Agent 工程手册

回答本项目知识问题前先读 research/LEARNING_NOTES.md，并按来源 ID 查 research/source-audit.json。涉及 SDK、模型、协议、价格、许可证和数据保留时重新查官方资料。

再读取 research/COURSE_UPDATES.md，按其中的固定版本来源和验证回执使用增量结论；原始快照与新增案例的核验日期、预览状态及测试范围分别保留。

课程源文件在 content/*.mjs，修改后运行 node scripts/prepare-content.mjs；构建前会自动执行。不要把合成数据、原创面试题或离线模拟包装成真实公司的结果。

学习同步用平台身份，不接受客户端指定用户 ID；记录更新保留版本比较和冲突处理。数据库结构仅用 drizzle 迁移，不在请求内建表。修改同步或实验逻辑时运行对应测试。

提交说明用直白中文，说明改了什么、如何验证。
