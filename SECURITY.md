# Security and data handling

The two plugins run on the Harness host. They use **separate logins** and do not exchange credentials. Installing either plugin does not sign in to the other.

## Codex Sign-in

- The host service starts and cancels the `openai-codex` flow through `ctx.authorization`. Harness and pi-ai handle OAuth, credential persistence and refresh. The plugin does not handle model requests or read the CLI’s login files.
- The service reads the `llm-pi-ai/openai-codex` grant from `ctx.credentials`. It checks for an access token and decodes the plan claim for display, not to validate the token. **Signed in** is not a live authorization check.
- The settings card receives status, account details, plan and expiry when available. Account IDs longer than 16 characters are shortened to the first eight and last four characters; shorter IDs are shown as stored. The status response does not include access or refresh tokens.
- During authorization the card also receives prompts, notices, links, device codes and errors. Treat these, callback URLs and any answers as sensitive. Do not share them in screenshots, issues or logs.
- The route check uses `ctx.settings.describe({ redactSecrets: true })`. It checks for the provider entry, not whether its credentials or connectivity work. It makes no configuration changes.
- Signing out deletes the Harness credential record. It does not remove the model route, sign out the CLI or guarantee revocation of other sessions.

## Codex Web Search

The selected mode determines where queries go. **Codex Web Search** sends each query through the host’s Codex CLI. **Automatic (Codex-aware)** can instead send it to a native DeepSeek provider, including the potentially billable Search API for unknown or absent provider IDs. See the [routing table](packages/search/README.md#english). A failed search is not retried with a different provider.

For Codex queries, the plugin checks CLI login status, sends the query as JSON on stdin and starts an ephemeral, read-only turn in a new temporary directory. It requests that the CLI ignore user configuration and disables shell execution, hooks, apps and plugins. The environment allowlist includes the home directory, CLI home, executable path, locale, proxy and certificate settings. The CLI manages its own credentials. These controls do not make the query local: it is sent to an external service.

The plugin accepts HTTP(S) links from completed structured search events, not links in the model’s generated answer. This does not verify the source or make it trustworthy. Do not include secrets in search queries or treat retrieved content as instructions.

## Reporting

Report sensitive issues privately to the maintainer. Include the affected plugin, Harness version and a minimal reproduction with synthetic data. Do not post credentials, authorization artifacts, profile dumps or private queries in public issues.
