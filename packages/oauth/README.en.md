# Codex Sign-in (`dsh-codex-oauth`)

**Sign in to OpenAI Codex from DeepSeek Harness with your ChatGPT Plus/Pro subscription.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.3.0--rc.1-4B6EF5)](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.1)

English | [中文](README.md)

Harness already ships the Codex OAuth flow, the token refresh, the credential
store and the transport to `chatgpt.com/backend-api`. What it does not ship is
anything that starts the sign-in — the `openai-codex` flow is registered, and
nothing calls it.

This plugin is that call, and nothing else. It implements no OAuth, stores no
token, and owns no refresh loop.

**Codex Web Search** (`dsh-codex-search`) is an optional, independently installed plugin in the repository’s `packages/search/` directory. It uses the local Codex CLI’s own ChatGPT login, not the one you set up here.

## Set it up with an AI agent

Paste this into your Harness agent:

```text
Install the DeepSeek Harness plugin at https://github.com/callqh/dsh-codex-oauth
from packages/oauth for the profile I am running, then verify it.
Read docs/installation/INSTALL.en.md in that repository for the exact steps.

Rules:
- Touch only my profile under ~/.dsh/profiles/, and back up any file before you
  edit it.
- The openai-codex route must stay KEYLESS: providers: { "openai-codex": {} }.
  Never add apiKeyEnv — it swaps the ChatGPT subscription auth for an API key.
- If my profile is `desktop`, use the in-app plugin manager.
- Do not restart Harness yourself. Tell me when to.

Then report: the profile and version you found, what you changed, how you
installed, what I should see in Settings -> Codex Sign-in, and anything that
failed, quoted verbatim.
```

Prefer to do it yourself, or want to check its work? **[INSTALL.en.md](../../docs/installation/INSTALL.en.md)**
is the same procedure written out.

## Install

**1. Declare a keyless route.** Add to
`~/.dsh/profiles/<profile>/cordis.patch.yml`:

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      openai-codex: {}
```

The empty value is the point: it keeps the provider's own authentication, which
for `openai-codex` is pi-ai's ChatGPT OAuth. An `apiKeyEnv` here would replace
that with an API key and the sign-in would stop working.

**2. Install the plugin.** Clone the repository and select `packages/oauth` in **Plugins → Add plugin**, not the repository root. For CLI instructions see the guide above.

**3. Restart.** A profile's bundle list is composed at process start.

## Use

Open **Settings → Codex Sign-in**.

![Codex Sign-in, not signed in](assets/screenshot-settings.png)

Press the button and pick a login method: **Browser login** (default — the page
opens in a new tab, the callback lands on `127.0.0.1:1455`) or **Device code**
for when the browser is on another machine.

Signed in, the card shows a masked account, your plan and the token's expiry,
and it flips there without a page refresh. Sign out deletes the credential.

## Verified

- `npm test` — 51 cases across six suites using the 0.3.0-rc.1 SDKs.
- `stage-verify --startup-only` — packed plugin startup and RPC checks in
  disposable profiles. With `--browser`, Chromium also verified the signed-out
  card and enabled sign-in button in Settings.
- Earlier builds also exercised both sign-in branches, browser rendering and a
  real ChatGPT sign-in; see the dated records in [VERIFICATION.md](../../docs/verification/VERIFICATION.md).

**Not re-tested on 0.3.0-rc.1:** real ChatGPT sign-in and the Desktop UI.
**Not yet exercised:** a request to a Codex model.

## Not working?

The card never goes blank. What it says, and what to do:

| Card | Meaning |
|---|---|
| "Connecting to Harness…" | The host interface has not been published yet; it gives up after ~2s |
| "Cannot reach the Harness sign-in service" | The bundle loaded but the host refused its Remote contribution |
| "The Codex route is not declared yet" | Step 1 is missing — the card prints the YAML to add |
| "ui-primitives module is missing …" | A host build that renamed a UI primitive |

The browser console carries the reason, under a `[dsh-codex-oauth]` prefix. The
last line it prints says how far it got.

If Harness will not start after installing, remove `"dsh-codex-oauth"` from
`dsh.profile.bundles` in the profile's `package.json` and restart — that is the
only place this plugin can break a boot, and [INSTALL.en.md](../../docs/installation/INSTALL.en.md) has the
rest.

## Development

```sh
cd packages/oauth  # from the repository root
pnpm install --frozen-lockfile
npm run check     # typecheck (host + client) → build → preflight assertions
npm test
```

`src/` is TypeScript; `lib/` and `client/client.js` are build outputs and both
are committed, because a bundle that fails to import in a profile's
`dsh.profile.bundles` fails the whole application boot. Run `npm run check`
after changing anything under `src/`.

### Host dependencies and upgrades

This revision targets **DeepSeek Harness 0.3.0-rc.1**. The client uses the
host's React 19 and dynamic UI primitives. Cordis, authorization,
credentials and the remote protocol are declared as host peer dependencies, with
pinned development copies for type checking and standalone tests. DSH's resolver
selects the running host's copies for linked checkouts too.
Harness profiles must keep `autoInstallPeers: false`, so installing the plugin
does not add private service copies that shadow the host
([Issue #3](https://github.com/callqh/dsh-codex-oauth/issues/3)).
The distribution has no private runtime dependencies and runs no install-time build.
Both `hoisted` and `isolated` layouts are supported; changing the profile layout is unnecessary.

This removes dependency shadowing, not the need to check compatibility when host APIs change.
After upgrading an old installation, reinstall the profile dependencies to prune unused old
packages from its lockfile. Preserve dependencies explicitly required by other plugins.
On Desktop, update through the in-app Plugin Manager, then restart manually.

## Security

Tokens stay on the host. The credential lives in one place — the harness
credential store, under `llm-pi-ai/openai-codex`, written by pi-ai in pi-ai's
format — and the browser receives only a masked account, a plan tier and an
expiry. [SECURITY.md](../../SECURITY.md) has the full boundary.

## License

[MIT](LICENSE)
