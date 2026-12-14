# 安装 Codex 插件

[English](INSTALL.en.md) | 中文

这两个插件适用于 **DeepSeek Harness `^0.3.0-rc.2`**，可以单独安装。只想用 Codex 搜索时，不需要配置 Codex 模型路由；只想使用模型时，不需要安装 Codex CLI。

## 从 GitHub 一次安装两个插件

1. 确认当前 profile 和 Harness 版本（使用 CLI 时可运行 `dsh --version`）。若已单独安装插件，请先卸载独立版本。卸载搜索插件前，请先选择其他搜索提供方并保存。
2. 打开 **插件 → 添加插件**，粘贴 `https://github.com/kikitte/dsh-codex`，点击 **安装**。`dsh-codex` 组合包包含两个插件，无需构建。
3. 确认两个插件均已启用。仅在插件管理器提示时重启。安装不会自动登录或更改搜索提供方，请按下方说明分别配置。

## 从本地目录安装

在运行 Harness 的主机上克隆[仓库](https://github.com/kikitte/dsh-codex)。在 **插件 → 添加插件** 中输入仓库根目录的绝对路径以安装两个插件，或输入下表中对应目录的绝对路径以单独安装。链接安装后请保留目录及其路径。组合包与独立插件使用相同的条目 ID，请勿重复安装。

| 要做什么 | 添加的目录 | 安装后打开 |
| --- | --- | --- |
| 用 ChatGPT 订阅访问 Codex 模型 | `packages/oauth` | 设置 → Codex 登录 |
| 通过 Codex CLI 搜索网页 | `packages/search` | 插件 → 网页搜索与获取 → 网页搜索提供方 |

## 配置 Codex 登录

在 **设置 → 模型** 中确认 `openai-codex` 路由已声明。若尚未配置，选择 **添加模型提供商 → 第三方模型提供商**，从内置目录选择 `openai-codex`，将 API 密钥留空并保存。使用 ChatGPT Plus 或 Pro 订阅时不要配置 `apiKeyEnv`。登录插件只检查路由是否存在，不会替你修改路由。

如果直接维护 profile 配置，先备份当前 profile 的 `cordis.patch.yml`。默认位置是 `~/.dsh/profiles/<profile>/`，自定义 DSH 主目录时以实际路径为准。若已有 `llm-pi-ai` 条目，只将 `openai-codex: {}` 合并到它的 `config.providers` 下，保留其他供应商，不要重复添加条目。

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      openai-codex: {}
```

让配置生效后，在 **设置 → Codex 登录** 点击 **使用 ChatGPT 账号登录**。浏览器与 Harness 在同一台主机时可用浏览器授权；远程访问时可选择设备码。按授权页提示完成登录，再在模型选择器中选择 `openai-codex` 下的模型。

**已登录不代表路由可用。** 卡片显示的是本地凭证状态。若模型不可用，检查当前 profile、路由、账号权限和请求错误；不要用 API Key 替代订阅配置来排错。

## 配置 Codex 网页搜索

在 Harness 主机上，以运行 Harness 的系统用户检查 Codex CLI。尚未登录时运行 `codex login` 并选择 ChatGPT。

```sh
codex --version
codex login status
```

登录状态应为 `Logged in using ChatGPT`。在 **插件 → 网页搜索与获取 → 网页搜索提供方** 中选择并保存：

- **Codex Web Search**：所有对话的网页搜索都使用 Codex CLI，每次查询都可能消耗订阅额度或点数。
- **Automatic (Codex-aware)**：只有 `openai-codex` 走 Codex CLI。`deepseek-official` 和 `deepseek-account` 使用 DeepSeek 服务端搜索；其他或缺失的供应商 ID 使用可能收费的 DeepSeek Search API。

这是整个 profile 的设置，不会更改「网页获取提供方」。内置的「自动选择」不是插件的自动模式。详见[路由与排错](../../packages/search/README.md)。

## 用 CLI 链接本地包

如果使用 `dsh plugin` 管理依赖，在仓库根目录运行所需的命令。示例使用 POSIX shell 和 `web` profile，请换成实际 profile 名称。

```sh
# Codex 登录
dsh plugin --profile web add "dsh-codex-oauth@link:$PWD/packages/oauth"
# Codex 网页搜索
dsh plugin --profile web add "dsh-codex-search@link:$PWD/packages/search"
```

`dsh plugin` 将参数转发给 pnpm。添加依赖和启用插件是两件事：请在插件管理器中确认已启用。手动管理加载列表时，先备份 profile 的 `package.json`，再确认 `dsh.profile.bundles` 包含所选包名，保留已有条目。保留 `autoInstallPeers: false`，由 Harness 提供共享服务。

## 排错与卸载

- **组合包**：卸载 `dsh-codex` 会同时移除两个插件。请先按下方两项移除说明进行准备。如需保留其中一个插件，可再单独安装其目录。
- **找不到设置项**：检查版本、当前 profile、链接目录和插件启用状态。提示无法连接 `codexAuth` 时，检查宿主是否加载了登录服务；反馈问题前请隐去授权信息。
- **有登录卡片但没有搜索工具**：两者使用不同凭证。检查选中的网页搜索提供方、当前对话的供应商及其凭证。使用 Codex 时还要确认 Harness 进程能找到 `codex`。
- **移除登录插件**：如需同时删除 Harness 中的 Codex 凭证，先在卡片中退出登录。卸载插件不会自动删除模型路由。
- **移除搜索插件**：先选择并保存其他网页搜索提供方，再在插件管理器中移除插件。无需退出 Codex CLI。
