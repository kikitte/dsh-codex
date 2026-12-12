# DeepSeek Harness 的 Codex 插件

[English](README.en.md) | 中文

两个插件可以单独安装，也可以一起使用。它们的登录状态互不共享。当前支持 **DeepSeek Harness 0.3.0-rc.1**。

| 插件 | 用途 | 依赖 |
| --- | --- | --- |
| [Codex 登录](packages/oauth/README.md) | 在 Harness 设置中登录 ChatGPT，使用 Codex 模型 | ChatGPT Plus / Pro 和无 API Key 的 `openai-codex` 路由；不需要 Codex CLI |
| [Codex 网页搜索](packages/search/README.md) | 让所有对话或仅 Codex 对话使用 Codex 搜索 | 在 Harness 主机上用 ChatGPT 登录的 Codex CLI；不需要登录插件 |

## 安装

克隆仓库后，在 Harness 的 **插件 → 添加插件** 中选择对应的本地目录。**不要添加仓库根目录**，它是开发工作区。安装时不需要构建。

- `packages/oauth`：先按[安装指南](docs/installation/INSTALL.md)声明路由，再打开 **设置 → Codex 登录**。
- `packages/search`：在网页搜索设置中选择 **Codex Web Search** 或 **Automatic (Codex-aware)** 并保存。自动模式下，非 Codex 且非 DeepSeek 官方或账号的路由会使用可能收费的 DeepSeek Search API。

旧版链接安装：将原来指向仓库根目录和 `search/` 的链接分别改到上述目录。插件 ID 不变。使用插件管理器时，若提示已安装，请移除旧链接后再添加新目录。请保留本地仓库。

## 开发

在仓库根目录使用 Node.js 24.22.3 和 pnpm 12：

```sh
pnpm install --frozen-lockfile
pnpm check    # 类型检查、构建、预检及搜索插件语法检查
pnpm test     # 运行两个插件的测试，包含打包测试
pnpm verify   # 只验证独立安装包
```

`pnpm build` 重建登录插件已提交的产物；搜索插件直接运行 JavaScript。用 `pnpm --filter dsh-codex-search test` 单独测试一个插件。设置 `DSH_INSTALL_DIR` 为 DSH CLI 安装目录可启用 WebRuntime 集成测试。

[安全边界](SECURITY.md) · [架构图](docs/architecture/) · [登录验证记录](docs/verification/VERIFICATION.md) · [MIT](LICENSE)
