# Codex Sign-in · `dsh-codex-oauth`

English | [中文](README.md)

Sign in to Codex in **DeepSeek Harness `^0.3.0-rc.2`** with a ChatGPT Plus or Pro subscription. No API key or Codex CLI is required. This plugin does not sign in to Codex CLI or enable web search.

## Get started

1. In **Plugins → Add plugin**, select `packages/oauth` in the local checkout and confirm the plugin is enabled.
2. In **Settings → Models**, confirm that `llm-pi-ai` declares `openai-codex`. For subscription access, use `openai-codex: {}` without `apiKeyEnv`.
3. Open **Settings → Codex Sign-in** and click **Sign in with ChatGPT**. Use browser authorization locally or a device code for a remote host. If the page does not open automatically, use the link on the card.
4. After authorization, select a model under `openai-codex` in the model picker.

![Codex Sign-in settings before signing in](assets/screenshot-settings.png)

The card reads the account identifier, plan and expiry from the stored credential. Missing details appear as unknown. **Signed in** does not mean the model route is configured or that a request will succeed. If the card warns about a missing route, check the active profile’s model settings.

**Sign out** deletes the `llm-pi-ai/openai-codex` credential from Harness. It does not sign you out of Codex CLI. Keep authorization links, device codes and callback information private.

## Responsibilities

`src/client` provides the settings card. The `codexAuth` service in `src/host` relays authorization prompts, answers and cancellations. `src/shared` defines the status types. Harness and pi-ai handle authorization, credential storage, refresh and model requests. The plugin does not proxy model traffic.

The host entry `lib/index.js` and browser bundle `client/client.js` ship with the package. No install-time build is required. For development, run `pnpm --filter dsh-codex-oauth check` and `pnpm --filter dsh-codex-oauth test` from the repository root.

[Installation and troubleshooting](../../docs/installation/INSTALL.en.md) · [Security](../../SECURITY.md) · [Verification](../../docs/verification/VERIFICATION.md) · [MIT](LICENSE)
