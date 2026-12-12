# Codex Web Search (`dsh-codex-search`)

Optional, separately installed DSH 0.3.0-rc.1 bundle. In **Plugins → Add plugin**, select `packages/search` from the local checkout, not the repository root. In **Plugins → Web search and fetch → Web search provider**, choose a mode and **Save**. This applies to the whole profile. To undo, select your previous provider before removing the bundle. Installation does not change your selection or web fetch.

- **Codex Web Search** (`codex-search`) uses Codex for every search.
- **Automatic (Codex-aware)** (`codex-search-auto`) chooses for each search using the chat provider ID, not the model name. Switching models changes the next search. Different sessions can use different backends concurrently.
- **Automatic** is the unchanged built-in DSH mode. It does not prefer Codex.

The plugin entry ID is `codex-search`. If upgrading from an earlier development build and the picker shows **(not loaded)**, reselect the corresponding mode and save it to update the stored ID.

| Chat provider ID | Automatic (Codex-aware) backend |
| --- | --- |
| `openai-codex` | Codex Web Search |
| `deepseek-official`, `deepseek-account` | DeepSeek server-side search |
| Other or absent | DeepSeek Search API (may incur charges) |

No cross-provider fallback. If credentials are missing, DSH can omit `web_search` for that route. Native DeepSeek providers retain their own billing and credential settings. RC1 has no public provider-by-ID execution API, so this version reads the two native registrations from the internal map without modifying it. A missing or incompatible registry fails the affected search instead of switching providers.

## Codex requirements

Requires the official `codex` CLI on the Harness host, signed in with ChatGPT (`codex login status`). The separate **Codex Sign-in** plugin (`dsh-codex-oauth`) is not required and does not sign you in to the CLI. Each Codex search query uses a separate Codex turn and may consume plan allowance or credits. No API key fallback is provided.

Targets Codex CLI 0.177.1 with `gpt-6-luna` and the experimental `standalone_web_search` feature. An unavailable model, CLI or structured search may prevent searching. Run `npm test` here for offline checks. Set `DSH_INSTALL_DIR` to the CLI installation to include the real WebRuntime contract test. For a live check, select **Automatic (Codex-aware)**, use an `openai-codex` chat, ask the agent to call `web_search` for one public query and check for **Codex Web Search** and source URLs.

The host sends the query via stdin to an ephemeral read-only CLI turn in a fresh temporary directory, ignoring user configuration and disabling shell, hooks, apps and plugins. Only structured search results are used, never the generated answer. No CLI transcripts or credentials are stored by this bundle. Treat external results as untrusted.

## Live verification (2026-12-12)

With **Automatic (Codex-aware)** temporarily selected on the running host, `web_search` for `site:iana.org IANA example domains documentation RFC 2606` returned the ChatGPT provider label and ten results including [IANA-managed Reserved Domains](https://www.iana.org/domains/reserved). The DeepSeek branches were verified using fixture backends in the installed RC1 WebRuntime, without live DeepSeek calls. The prior Automatic selection was restored.

On the running DSH Web 0.3.0-rc.1 host with Codex CLI 0.177.1, the agent called `web_search` with `{"queries":["site:rfc-editor.org RFC 9110 HTTP Semantics Fielding"]}`. The result carried the provider label and ten results, including [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html). A temporary provider selection was removed afterward: search returned to Automatic, fetch stayed on Direct fetch, and the companion remained installed. This tested the agent-to-provider path, not browser controls or the separate OAuth plugin's grant.
