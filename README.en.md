# Codex plugins for DeepSeek Harness

English | [中文](README.md)

Install either plugin or both. They use separate logins and target **DeepSeek Harness 0.3.0-rc.1**.

| Plugin | Purpose | Requirements |
| --- | --- | --- |
| [Codex Sign-in](packages/oauth/README.en.md) | Sign in to ChatGPT from Harness Settings to use Codex models | ChatGPT Plus / Pro and a keyless `openai-codex` route. No Codex CLI needed. |
| [Codex Web Search](packages/search/README.md) | Use Codex search in every chat or only in Codex chats | Codex CLI signed in with ChatGPT on the Harness host. No Sign-in plugin needed. |

## Install

Clone the repository, then select the desired local directory in **Plugins → Add plugin**. **Do not install the repository root**: it is a development workspace. Neither plugin needs an install-time build.

- `packages/oauth`: follow the [installation guide](docs/installation/INSTALL.en.md) to declare the route, then open **Settings → Codex Sign-in**.
- `packages/search`: select **Codex Web Search** or **Automatic (Codex-aware)** in web search settings and save. In automatic mode, routes other than Codex and DeepSeek official/account use the potentially billable DeepSeek Search API.

Upgrading a linked checkout? Replace links to the old root and `search/` with the respective directories above. The plugin IDs are unchanged. If the plugin manager reports an existing installation, remove the old link before adding the new directory. Keep the checkout in place.

## Develop

Run from the repository root with Node.js 24.22.3 and pnpm 12:

```sh
pnpm install --frozen-lockfile
pnpm check    # typecheck, build, preflight and Search syntax checks
pnpm test     # both suites, including packaging tests
pnpm verify   # packed installations only
```

`pnpm build` regenerates Sign-in’s committed outputs. Search runs directly from JavaScript. Use `pnpm --filter dsh-codex-search test` to target one plugin. Set `DSH_INSTALL_DIR` to the DSH CLI installation directory to include the WebRuntime integration test.

[Security](SECURITY.md) · [Architecture](docs/architecture/) · [Sign-in verification](docs/verification/VERIFICATION.md) · [MIT](LICENSE)
