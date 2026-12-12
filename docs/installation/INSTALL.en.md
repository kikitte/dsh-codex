# Install the Codex plugins

English | [中文](INSTALL.md)

Both plugins target **DeepSeek Harness 0.3.0-rc.1**. Install either or both. Search alone needs no Codex model route; Sign-in alone needs no Codex CLI.

## Choose the package directory

1. Keep a local copy of the [repository](https://github.com/callqh/dsh-codex-oauth) on the Harness host. Check your active profile and Harness version. For CLI installations, run `dsh --version`.
2. In **Plugins → Add plugin** for that profile, select the local directory below. The repository root is not a plugin. Neither package needs an install-time build.
3. Confirm the plugin is enabled. Restart if the plugin manager requests it. A linked installation uses the files in place, so keep the checkout at that path.

| Goal | Directory | Where to go next |
| --- | --- | --- |
| Access Codex models with a ChatGPT subscription | `packages/oauth` | Settings → Codex Sign-in |
| Search the web through Codex CLI | `packages/search` | Plugins → Web search and fetch → Web search provider |

## Configure Codex Sign-in

In **Settings → Models**, check that the `openai-codex` route is declared. If missing, choose **Add model provider → Third-party model provider**, select `openai-codex` from the catalog and save with the API key blank. Do not set `apiKeyEnv` for a ChatGPT Plus or Pro subscription. The plugin checks whether the route exists; it does not edit the route.

If you maintain the profile configuration directly, back up its `cordis.patch.yml` first. The default profile directory is `~/.dsh/profiles/<profile>/`; use the actual location if you set a custom DSH home. If `llm-pi-ai` already exists, merge only `openai-codex: {}` into its `config.providers`. Keep other providers and do not duplicate the entry.

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      openai-codex: {}
```

Once the configuration is active, open **Settings → Codex Sign-in** and select **Sign in with ChatGPT**. Use browser authorization when the browser is on the Harness host, or select device code for a remote host. Follow the authorization prompts, then select a model under `openai-codex`.

**Signed in does not prove the route works.** The card reflects a stored credential. If a model is unavailable, check the active profile, route, plan access and request error rather than replacing subscription authentication with an API key.

## Configure Codex Web Search

On the Harness host, check the CLI as the same system user that runs Harness. If needed, run `codex login` and choose ChatGPT.

```sh
codex --version
codex login status
```

Expect `Logged in using ChatGPT`. Under **Plugins → Web search and fetch → Web search provider**, choose a mode and **Save**:

- **Codex Web Search** uses Codex CLI for all chats. Each query may consume plan allowance or credits.
- **Automatic (Codex-aware)** uses Codex CLI only for `openai-codex`. `deepseek-official` and `deepseek-account` use DeepSeek server-side search. Other or missing provider IDs use the potentially billable DeepSeek Search API.

This profile-wide setting does not change the web fetch provider. The built-in **Automatic** option is distinct from the plugin’s automatic mode. See [routing and troubleshooting](../../packages/search/README.md#english).

## Link packages from the CLI

If you manage dependencies with `dsh plugin`, run the desired command from the checkout root. These POSIX shell examples use the `web` profile; substitute your actual profile name.

```sh
# Codex Sign-in
dsh plugin --profile web add "dsh-codex-oauth@link:$PWD/packages/oauth"
# Codex Web Search
dsh plugin --profile web add "dsh-codex-search@link:$PWD/packages/search"
```

`dsh plugin` forwards its arguments to pnpm. Adding a dependency and enabling a plugin are separate steps. Confirm activation in the plugin manager. If managing the bundle list manually, back up the profile’s `package.json` and ensure `dsh.profile.bundles` includes the chosen package name without replacing existing entries. Keep `autoInstallPeers: false` so Harness supplies the shared services.

## Troubleshooting and removal

- **Missing settings:** Check the version, active profile, linked directory and enabled state. If `codexAuth` is unreachable, check that the host loaded the Sign-in service. Redact authorization details before sharing diagnostics.
- **Sign-in works but search is missing:** The plugins use separate credentials. Check the selected search provider, the chat provider and its credentials. For Codex, verify the Harness process can find `codex`.
- **Remove Sign-in:** To also delete the Harness Codex credential, sign out on the card first. Removing the plugin does not delete the model route.
- **Remove Search:** Select and save another search provider before removing the plugin in the plugin manager. There is no need to sign out of Codex CLI.
