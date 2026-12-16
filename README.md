# DeepSeek Harness 的 Codex 插件

[English](README.en.md) | 中文

两个插件可以单独安装，也可以一起使用。它们的登录状态互不共享。两个插件都支持 **DeepSeek Harness `0.3.0-rc.3`**，并兼容 `0.3.0-rc.2`。

| 插件 | 用途 | 依赖 |
| --- | --- | --- |
| [Codex 登录](packages/oauth/README.md) | 在 Harness 设置中登录 ChatGPT，使用 Codex 模型 | ChatGPT Plus / Pro 和无 API Key 的 `openai-codex` 路由；不需要 Codex CLI |
| [Codex 网页搜索](packages/search/README.md) | 让所有对话或仅 Codex 对话使用 Codex 搜索 | 在 Harness 主机上用 ChatGPT 登录的 Codex CLI；不需要登录插件 |

## 安装

要**一次安装两个插件**，打开 **插件 → 添加插件**，粘贴以下地址，点击 **安装**：

```text
https://github.com/kikitte/dsh-codex
```

无需构建。若已单独安装其中任一插件，请先卸载单独安装的版本，避免重复注册。若**只安装一个插件**，请在运行 Harness 的主机上克隆仓库，输入下方对应目录的绝对路径。链接安装后请保留该目录。

- `packages/oauth`：确认 `openai-codex` 路由已声明，再打开 **设置 → Codex 登录**。
- `packages/search`：在 **插件 → 网页搜索与获取 → 网页搜索提供方** 中选择 **Codex Web Search** 或 **Automatic (Codex-aware)** 并保存。后者会将未匹配到 Codex 或 DeepSeek 官方、账号路由的请求交给可能收费的 DeepSeek Search API。

详见[安装、配置与卸载指南](docs/installation/INSTALL.md)。也可以把下面的请求交给 Harness 助手，将第一行改成需要的插件名称：

```text
请为当前 profile 安装 Codex 登录。
阅读 https://github.com/kikitte/dsh-codex 中的 docs/installation/INSTALL.md，
核对版本，只安装指定插件对应的子目录。修改配置前先备份，保留已有设置。
不要代我登录、填写 API Key、切换搜索提供方或重启。请确认插件已启用，并告诉我下一步操作。
```

## 开发

在仓库根目录使用 Node.js 24.22.3 和 pnpm 12：

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check    # 类型检查、构建、预检及搜索插件语法检查
pnpm test     # 运行两个插件和组合包的测试
pnpm verify   # 只验证组合包和两个独立安装包
```

`pnpm build` 重建登录插件已提交的产物；搜索插件直接运行 JavaScript。用 `pnpm --filter dsh-codex-search test` 单独测试一个插件。设置 `DSH_INSTALL_DIR` 为 DSH CLI 安装目录可启用 WebRuntime 集成测试。

[安全边界](SECURITY.md) · [登录架构图](docs/architecture/architecture-handdrawn.svg) · [验证指南](docs/verification/VERIFICATION.md) · [MIT](LICENSE)
