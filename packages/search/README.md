# Codex Web Search · `dsh-codex-search`

[中文](#中文) · [English](#english)

## 中文

为 **DeepSeek Harness `^0.3.0-rc.2`** 的 `web_search` 提供两种搜索模式。插件不更改网页获取方式，也不依赖 Codex 登录插件。

1. 在运行 Harness 的主机上，使用同一系统用户执行 `codex login`，选择 ChatGPT。`codex login status` 应显示 `Logged in using ChatGPT`。仅使用 API Key 登录不适用。
2. 在 **插件 → 添加插件** 中选择本地仓库的 `packages/search` 目录。
3. 在 **插件 → 网页搜索与获取 → 网页搜索提供方** 中选择下列模式并保存。此设置对整个 profile 生效。安装本身不会改变当前选择。

**Codex Web Search**（`codex-search`）对所有对话使用 Codex CLI。每个查询单独执行一次，可能消耗订阅额度或点数。

**Automatic (Codex-aware)**（`codex-search-auto`）按每次请求的供应商 ID（`llmProvider`）选择搜索服务，不按模型名称判断。这与内置的「自动选择」不同。

| 对话供应商 ID | 自动模式使用的搜索服务 |
| --- | --- |
| `openai-codex` | Codex Web Search |
| `deepseek-official`、`deepseek-account` | DeepSeek 服务端搜索 |
| 其他或缺失 | DeepSeek Search API，可能收费 |

插件不会在失败后改用另一家服务。若缺少凭证，当前对话可能没有 `web_search` 工具。Codex 路径以 CLI **0.177.1** 为测试基准，使用 `gpt-6-luna` 和实验功能 `standalone_web_search`。失败时请检查 Harness 进程的 `PATH`、CLI 登录状态、模型权限及额度。卸载前请先选择其他搜索提供方并保存。

## English

This plugin provides two `web_search` modes for **DeepSeek Harness `^0.3.0-rc.2`**. It does not change web fetch or require the Sign-in plugin.

1. On the Harness host, run `codex login` as the same system user and choose ChatGPT. `codex login status` must report `Logged in using ChatGPT`. API-key-only login does not qualify.
2. In **Plugins → Add plugin**, select `packages/search` in the local checkout.
3. Under **Plugins → Web search and fetch → Web search provider**, choose a mode and **Save**. This setting applies to the whole profile. Installation does not change the selection.

**Codex Web Search** (`codex-search`) uses Codex CLI for every chat. Each query starts a separate turn and may consume plan allowance or credits.

**Automatic (Codex-aware)** (`codex-search-auto`) chooses a backend for each request by provider ID (`llmProvider`), not model name. It is distinct from the built-in **Automatic** option.

| Chat provider ID | Backend in Codex-aware mode |
| --- | --- |
| `openai-codex` | Codex Web Search |
| `deepseek-official`, `deepseek-account` | DeepSeek server-side search |
| Other or missing | DeepSeek Search API, potentially billable |

There is no cross-provider fallback. Missing credentials may make `web_search` unavailable for that chat. The Codex path targets CLI **0.177.1**, `gpt-6-luna` and the experimental `standalone_web_search` feature. If it fails, check the Harness process’s `PATH`, CLI login, model access and quota. Select and save a different provider before removing the plugin.

## Implementation

`src/index.js` registers both providers. `src/routing.js` reads the native search registrations from the RC1 runtime’s internal map; an incompatible registry fails the affected native route. `src/codex.js` runs the CLI in a temporary directory and accepts only completed, structured search results, not generated prose. Treat results as untrusted.

Run `pnpm --filter dsh-codex-search test` from the workspace root. Set `DSH_INSTALL_DIR` to the installed DSH CLI package directory to include the WebRuntime contract test.
