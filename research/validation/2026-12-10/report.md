# 2026-12-10 课程补充验证记录

本期从上次待验证清单补入第 13、14、18 课，并根据 Agents SDK 0.27.0 补入第 23 课。四课都新增原创面试题，版本和适用条件随正文显示。各来源的固定链接与校验值见[本期来源登记](https://agent-fieldguide-shz-261112.sunhongzhi2025.chatgpt.site/downloads/verified-updates-2026-12-10.json)。

| 课程 | 核验结果 | 仍需验证 |
| --- | --- | --- |
| 13 会话历史 | 0.26.2 和 0.27.0 各测 4 个场景。默认输入残留上一轮助手消息。回调按完整轮裁剪。无可识别用户边界时，模型未被调用。成功时追加两项，原有条目不变 | 真实 Responses API 的接受条件，其他存储和复杂的多消息轮次 |
| 14 文件记忆 | 1.26.0 旧类发出弃用警告，新 provider 默认会话隔离。相同显式 scope 跨会话共享，不同租户 scope 隔离 | 旧格式数据搬迁、撤回和回滚 |
| 18 模型访问 | 执行 v4.94.0 的策略选择方法及匹配函数。默认策略须有模型定价。组、用户、key 专用策略取得并集，key 自身过滤继续缩小。空策略集合不授权 | 完整网关的数据库匹配、组功能资格、迁移、HTTP 和缓存失效 |
| 23 工具追踪 | 0.27.0 关闭敏感采集后，本地处理器仍就同一 span 收到调用 ID。默认导出不含该 ID 和示例参数、结果。关闭 tracing 时无通知 | 自定义提供方、生产导出器、访问与保留策略 |

完整轮次示例文档于北京时间 12 月 7 日 15:25 合入，于 12 月 10 日 02:22 发布的稳定标签中可查。函数工具追踪改动于 12 月 8 日 07:19 合入，在同一个稳定标签交付。Langfuse 策略的合并和发行分别为 12 月 4 日 18:44 和 18:53。[会话文档变更](https://github.com/openai/openai-agents-python/pull/6490) · [SDK 发行说明](https://github.com/openai/openai-agents-python/releases/tag/v0.27.0) · [追踪改动](https://github.com/openai/openai-agents-python/pull/6526) · [Langfuse 发行说明](https://github.com/langfuse/langfuse/releases/tag/v4.94.0)

## 复现 SDK 两个案例

在仓库根目录执行。使用 CPython 3.13、临时 SQLite 和 ScriptedModel，追踪只发给进程内处理器。

```sh
uv venv --python 3.13 /tmp/fieldguide-0262
uv pip install --python /tmp/fieldguide-0262/bin/python openai-agents==0.26.2
/tmp/fieldguide-0262/bin/python examples/contracts/verify_complete_turns.py

uv venv --python 3.13 /tmp/fieldguide-0270
uv pip install --python /tmp/fieldguide-0270/bin/python openai-agents==0.27.0
/tmp/fieldguide-0270/bin/python examples/contracts/verify_complete_turns.py
/tmp/fieldguide-0270/bin/python examples/contracts/verify_tool_trace.py
```

## 复现 Langfuse 策略选择

测试使用仓库已安装的 TypeScript。取固定提交 `bbe595ec7c819710bf4e6430ee839fdfa8eaf3b9` 的文件，按以下名称保存到同一个临时目录。输出记录实际输入源码的 SHA-256。测试仓储返回已匹配的合成规则，模型模式用已规范化的输入。

| 同一固定提交下的路径 | 保存文件名 |
| --- | --- |
| `web/src/features/ai-gateway/server/modelAccess/gatewayModelAccessPolicyService.ts` | `lf-494-policy-service.txt` |
| `web/src/features/ai-gateway/fns/matchesGatewayGlob.ts` | `matchesGatewayGlob.txt` |
| `web/src/features/ai-gateway/fns/gatewayModelPatterns.ts` | `gatewayModelPatterns.txt` |
| `web/src/features/ai-gateway/fns/compileGatewayModelAccessPolicies.ts` | `compileGatewayModelAccessPolicies.txt` |

```sh
node examples/contracts/verify_gateway_policies.mjs /tmp/fieldguide-langfuse-494
```

上游服务端用例补充了组资格和缓存的边界证据。课堂测试未连接真实网关、缓存、组织账户或模型服务。生产环境需用只读推理请求，核对权限变更前后的有效集合和审计回执。

## 复现文件记忆范围

使用框架公开的上下文 provider 和工具，全部读写在临时目录。官方于北京时间 11 月 13 日 16:28 发布的 1.26.0 记录了旧接口弃用和迁移条件。旧接口发出警告后仍可使用。这里未迁移真实旧数据。[官方发行说明](https://github.com/microsoft/agent-framework/releases/tag/python-1.26.0)

```sh
uv venv --python 3.13 /tmp/fieldguide-maf-126
uv pip install --python /tmp/fieldguide-maf-126/bin/python agent-framework-core==1.26.0
/tmp/fieldguide-maf-126/bin/python examples/contracts/verify_maf_file_memory.py
```
