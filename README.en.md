# Codex plugins for DeepSeek Harness

English | [中文](README.md)

Install either plugin or both. They use separate logins. Both support **DeepSeek Harness `0.3.0-rc.3`** and remain compatible with `0.3.0-rc.2`.

| Plugin | Purpose | Requirements |
| --- | --- | --- |
| [Codex Sign-in](packages/oauth/README.en.md) | Sign in to ChatGPT from Harness Settings to use Codex models | ChatGPT Plus / Pro and a keyless `openai-codex` route. No Codex CLI needed. |
| [Codex Web Search](packages/search/README.md#english) | Use Codex search in every chat or only in Codex chats | Codex CLI signed in with ChatGPT on the Harness host. No Sign-in plugin needed. |

## Install

To install **both plugins**, open **Plugins → Add plugin**, paste this URL and click **Install**:

```text
https://github.com/kikitte/dsh-codex
```

No build is needed. If either plugin is already installed separately, remove that installation before adding the bundle to avoid duplicate entries. For **one plugin only**, clone the repository on the Harness host and enter the absolute path to the corresponding directory below. Keep linked directories in place.

- `packages/oauth`: check that the `openai-codex` route is declared, then open **Settings → Codex Sign-in**.
- `packages/search`: under **Plugins → Web search and fetch → Web search provider**, select **Codex Web Search** or **Automatic (Codex-aware)** and save. The latter uses the potentially billable DeepSeek Search API for routes other than Codex and DeepSeek official/account.

See the [installation, configuration and removal guide](docs/installation/INSTALL.en.md). To ask a Harness agent to install a plugin, replace the name on the first line as needed:

```text
Install Codex Sign-in for the current profile.
Read docs/installation/INSTALL.en.md in https://github.com/kikitte/dsh-codex.
Check compatibility and install only the requested package directory. Back up configuration
before editing it and preserve existing settings. Do not sign in, enter an API key, switch
search providers or restart Harness. Confirm activation and tell me what to do next.
```

## Develop

Run from the repository root with Node.js 24.22.3 and pnpm 12:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check    # typecheck, build, preflight and Search syntax checks
pnpm test     # both plugin suites and the combined bundle
pnpm verify   # combined and standalone packaging tests only
```

`pnpm build` regenerates Sign-in’s committed outputs. Search runs directly from JavaScript. Use `pnpm --filter dsh-codex-search test` to target one plugin. Set `DSH_INSTALL_DIR` to the DSH CLI installation directory to include the WebRuntime integration test.

[Security](SECURITY.md) · [Sign-in architecture](docs/architecture/architecture-handdrawn.svg) · [Verification](docs/verification/VERIFICATION.md) · [MIT](LICENSE)
