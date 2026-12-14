# Codex 登录 · `dsh-codex-oauth`

[English](README.en.md) | 中文

在 **DeepSeek Harness `^0.3.0-rc.2`** 中用 ChatGPT Plus 或 Pro 订阅登录 Codex。无需 API Key，也无需 Codex CLI。此插件不会登录 Codex CLI 或启用网页搜索。

## 开始使用

1. 在 **插件 → 添加插件** 中选择本地仓库的 `packages/oauth` 目录，确认插件已启用。
2. 在 **设置 → 模型** 中确认 `llm-pi-ai` 已声明 `openai-codex`，使用订阅认证时保持 `openai-codex: {}`，不要设置 `apiKeyEnv`。
3. 打开 **设置 → Codex 登录**，点击 **使用 ChatGPT 账号登录**。在本机可通过浏览器授权；远程使用 Harness 时可选择设备码。若没有自动打开授权页，请使用卡片上的链接。
4. 完成授权后，在模型选择器中选择 `openai-codex` 下的模型。

![Codex 登录设置页，未登录状态](assets/screenshot-settings.png)

卡片从已保存的凭证读取账号标识、套餐和有效期。缺少的信息显示为未知。**已登录**不表示模型路由已配置，也不保证请求成功。看到路由提示时，请检查当前 profile 的模型配置。

**退出登录**会删除 Harness 中的 `llm-pi-ai/openai-codex` 凭证记录，不会退出 Codex CLI。请勿分享授权链接、设备码或回调内容。

## 插件负责什么

![从登录卡片发起授权，到返回登录状态的流程](assets/architecture-flow-simple.svg)

`src/client` 提供设置卡片，`src/host` 通过 `codexAuth` 服务转达授权提示、回答和取消操作，`src/shared` 定义双方共享的状态类型。Harness 和 pi-ai 负责授权、凭证存储、刷新及模型请求。插件不代理模型流量。

宿主入口为 `lib/index.js`，浏览器入口为 `client/client.js`。两者随包分发，不需要在安装时构建。开发时从仓库根目录运行 `pnpm --filter dsh-codex-oauth check` 和 `pnpm --filter dsh-codex-oauth test`。

[安装与排错](../../docs/installation/INSTALL.md) · [安全说明](../../SECURITY.md) · [验证指南](../../docs/verification/VERIFICATION.md) · [MIT](LICENSE)
