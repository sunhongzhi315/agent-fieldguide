# 复现三个版本案例

这组验证使用合成输入和本地替身，没有真实模型调用。版本与结果见 `research/validation/2026-11-25/report.md`。CodexProvider 是预览版；脚本不验证生产权限、账户额度、完整网关部署或真实账单。

先按仓库 README 安装网站依赖。下面命令在本仓库根目录执行，需要 uv、CPython 3.12、Node.js 22 和 Git。临时目录应为空；已有目录时复用自己的对应 checkout，不覆盖其他工作。

## LangGraph：修复前后使用同一测试

```sh
uv venv --python 3.12 /tmp/fieldguide-graph-new
uv pip install --python /tmp/fieldguide-graph-new/bin/python langgraph==1.2.24
/tmp/fieldguide-graph-new/bin/python examples/contracts/verify_langgraph.py --output /tmp/fieldguide-graph-new.json

uv venv --python 3.12 /tmp/fieldguide-graph-old
uv pip install --python /tmp/fieldguide-graph-old/bin/python langgraph==1.2.23
/tmp/fieldguide-graph-old/bin/python examples/contracts/verify_langgraph.py --expect-bug --output /tmp/fieldguide-graph-old.json
```

预期新版 4/4 通过。旧版四项都重现问题，`--expect-bug` 表示这是预期的对照结果。快照只使用可信本地 fixture；不是生产持久化器或用户数据删除实验。

## Langfuse：运行固定源码里的规则

```sh
git clone --filter=blob:none --no-checkout --depth 1 --branch v4.83.0 https://github.com/langfuse/langfuse.git /tmp/fieldguide-langfuse
git -C /tmp/fieldguide-langfuse sparse-checkout set ai-gateway web/src/features/ai-gateway/fns web/src/features/ai-gateway/server/auth web/src/features/ai-gateway/server/spendLimits
git -C /tmp/fieldguide-langfuse checkout v4.83.0
node --experimental-vm-modules examples/contracts/verify_langfuse.mjs --checkout /tmp/fieldguide-langfuse --output /tmp/fieldguide-langfuse-typescript.json
```

脚本校验提交 `fe82bdc24d3bbaac919b20d8fe8708920a9a81a8`，预期 11/11 通过。模式、页面与窗口模块直接执行；默认预算函数用 TypeScript AST 从原文件提取，只增加导出。环境配置与 Decimal 为测试替身。

上游 Rust 单元测试另需 rustup、原生编译器及网络访问。其 `ai-gateway/rust-toolchain.toml` 选择 Rust 1.98.0；本地结果为 7 项通过：

```sh
rustup toolchain install 1.98.0 --profile minimal
cargo +1.98.0 test --locked --manifest-path /tmp/fieldguide-langfuse/ai-gateway/Cargo.toml spend::
```

不要把过滤运行的 7 项写成全仓测试通过。并发超额的设计结论还需结合固定源码；本次没有测量真实 Redis 网关的并发超出量。

## CodexProvider：先运行定向测试

```sh
git clone --depth 1 --branch v1.0.0-alpha.1 https://github.com/openai/openai-agents-python.git /tmp/fieldguide-agents-sdk
uv venv --python 3.12 /tmp/fieldguide-sdk-tests
uv pip install --python /tmp/fieldguide-sdk-tests/bin/python --only-binary cryptography /tmp/fieldguide-agents-sdk cryptography==46.0.3 pytest pytest-asyncio pytest-mock inline-snapshot
```

进入 `/tmp/fieldguide-agents-sdk`，运行两个原有测试文件：

```sh
/tmp/fieldguide-sdk-tests/bin/python -m pytest tests/models/test_codex_provider.py tests/models/test_codex_inputs.py -q -o addopts=
```

本次结果 82 项通过。这些测试使用真实 Runner 和模拟 Core 事件。该发行提交的纯 Python 构建元数据仍为 0.25.0；预览原生 wheel 的发行版本为 1.0.0a1，不将二者混写。

更强的原生验证请按[该发行说明](https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.1)选择匹配平台与解释器的 wheel，先核对 SHA-256，再安装到独立虚拟环境，用 `python -I` 执行同一 checkout 的 `native/codex/verify_installed.py`。本次 macOS ARM64 wheel 在 ARM CPython 3.13.3 下通过，回执为 `research/validation/2026-11-25/sdk-native.json`。脚本隔离配置，以本地 HTTP 服务代替真实模型，覆盖真实原生运行时的 SDK 审批、恢复、流式输出及取消。
