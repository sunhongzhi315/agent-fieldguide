# Agent 工程手册

中文 Agent 业务开发学习网站，覆盖从基础到上线的 32 课、32 道原创面试题、3 个企业练习项目、3 个交互实验和 10 个开源项目。课程来源包含原始快照和按日期登记的版本补充。

**在线学习：[打开 Agent 工程手册](https://agent-fieldguide-shz-261112.sunhongzhi2025.chatgpt.site/)**

> **如需记录并同步学习进度、个人笔记，请注册并登录你自己的 ChatGPT 账号。**
> 课程可直接浏览。未登录时的临时记录只保存在当前浏览器；登录后可以保存到云端，并在其他设备登录同一账号后继续学习。每个人的学习记录按账号分别保存。

网站支持电脑和手机浏览器，在线学习不需要配置模型 API Key。使用网站中的登录入口登录自己的 ChatGPT 账号，没有账号时先自行注册。未登录的本机记录需要按页面提示迁移到登录账号。

进度、笔记、面试自评和项目清单按 Sites 提供的稳定用户 ID 存入 D1；同条记录发生冲突时由使用者选择版本。支持本机待同步副本、JSON 导入导出和 Markdown 笔记导出。

## 阅读内容与研究依据

- `content/lessons.mjs`：课程正文、练习、验收与来源。
- `content/interviews.mjs`、`content/projects.mjs`、`content/resources.mjs`：原创模拟题、项目与书架。
- `research/LEARNING_NOTES.md`：先研究后建站的学习笔记，后续对话的依据。
- `research/source-audit.json`：正文用途、适用边界、获取状态。
- `research/repositories.json`：仓库固定提交与已获取的文件。
- `research/source-check-report.json`：全部外链复查结果，保留失败重试记录。
- `research/PRODUCT_DESIGN.md`：信息结构、交互与跨设备设计。
- `content/verified-updates.mjs`：各期课程与面试题的版本补充、适用条件和相关课程入口。
- `research/verified-updates.json`：新增来源、固定提交、核验日期和结论边界。
- [2026-12-07 验证报告](research/validation/2026-12-07/report.md)：十个案例、稳定 SDK 和 LangGraph 的本地回执，以及仍待实践的范围。
- [2026-11-25 验证报告](research/validation/2026-11-25/report.md)：SDK 82 项定向测试及原生 wheel 集成验证、LangGraph 四项版本对照、Langfuse 11 项 TS 用例和 7 项 Rust 单元测试。
- [复现入口](examples/contracts/README.md)：测试脚本、所需版本、运行命令和验证限制。

`content/data.json` 和 `public/downloads/` 由 `node scripts/prepare-content.mjs` 生成，不要只修改生成文件。网站中的合成业务数据、建议验收条件和面试题不是生产案例或招聘原题。

## 本地开发

需要 Node.js 22.13+。离线工程练习需要 Python 3.11+。

```sh
git clone https://github.com/sunhongzhi315/agent-fieldguide.git
cd agent-fieldguide
npm run install:ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_boring_power_man.sql
npm run dev -- --hostname 127.0.0.1
```

开发地址为 `http://127.0.0.1:5173`。数据库初始化命令仅在首次运行时执行，已应用的迁移不要重放。首次预览可访问 `/signin-with-chatgpt?return_to=/`，使用 starter 提供的本地开发身份；该模拟不进入生产构建。生产认证由 Sites 平台管理。

## 验证

```sh
npm test
npm run check
python3 -m unittest discover -s examples/offline -v
python3 tests/local-api.py
python3 scripts/check-sources.py
```

`tests/local-api.py` 只连接运行在 127.0.0.1:5173 的开发环境，使用两个独立开发登录会话验证实际 D1 接口；不能用于生产。外链检查使用 GET、重定向跟随、TLS 验证、正文大小与标题检查；正文支持关系另在来源记录中核对。网络波动后可用 `--failed-only` 重试未通过项。

已完成的自动检查包括 18 项网站核心检查、9 项 Python/SQLite 边界测试及本地 API 集成检查。浏览器检查覆盖搜索、课程、自测、验收、笔记保存/重载、实验审批与去重，以及手机导航与溢出。

## 运行与能力边界

- 使用 Sites 提供的 Vinext starter，保留 `sites()` 构建集成；数据库逻辑在 `app/api/state/route.ts`，按平台验证的用户身份授权。
- 公开源码中的 `.openai/hosting.json` 保留本地 D1 绑定，移除了线上 Site 的项目 ID。自行部署时需要注册自己的 Site，并使用自己的身份和数据库配置；`drizzle/` 为版本化结构迁移，处理请求时不建表。
- 每条学习记录使用版本比较更新；旧版本写入返回 409。本机修改先持久化，网络恢复后尝试同步。
- 文本由 React 渲染，个人笔记不作为 HTML 执行。输入 schema、字段长度、记录键和同源写请求均检查。
- 实验室使用确定性脚本和合成资料，没有连接真实模型或企业系统。离线边界测试不证明真实模型质量、生产吞吐或通用安全能力。
- 课程内容在构建时保存快照；模型、SDK、协议、价格、许可证及数据保留策略会变化，使用前重新核对。

线上版本部署在 Sites 的 Vinext / Cloudflare Workers 运行环境，使用 D1 保存学习记录。完整功能依赖服务端 API、平台登录身份和数据库；GitHub Pages 只承载静态内容，不能独立运行当前完整版本。

仓库不包含个人学习记录、云端数据库、本地数据库、密钥或运行时会话。公开的 `research/` 是课程研究资料，个人笔记通过服务端按登录账号分别读写。

## 访问网站涉及的额度

当前网站没有接入真实模型，浏览课程和教学实验不会产生模型 API 调用。访问流量和保存的记录属于站点托管用量；通过 Codex 开发、修改网站属于 Codex 使用量。具体托管额度和计费规则以 [Sites 官方说明](https://learn.chatgpt.com/docs/sites?surface=web) 为准。访客登录自己的账号用于区分学习记录。

原始研究快照日期为 **2026-11-12**，三项版本案例补充核验于 **2026-11-25**。CodexProvider 为 `v1.0.0-alpha.1` 预览版；测试中的模型服务使用本地替身。真实模型质量、生产负载、完整 Langfuse 基础设施及两台实体设备同步尚未验证。发现错误或失效来源时，可以提交 Issue 或 Pull Request，并附上对应课程和原始资料链接。第三方资料与依赖的许可条件以其各自的许可证为准。
