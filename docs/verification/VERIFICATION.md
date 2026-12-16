# Verify the Codex plugins

Run from the workspace root with Node.js 24.22.3 and pnpm 12. The development SDKs target DeepSeek Harness **0.3.0-rc.3**. Run the runtime checks against both **0.3.0-rc.2** and **0.3.0-rc.3** to cover the minimum supported version and the build target.

## Workspace checks

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
git status --short -- packages/oauth/lib packages/oauth/client
pnpm test
```

`pnpm check` type-checks and builds Sign-in, validates its host and client entries, and checks the Search JavaScript syntax. The Git command should show no generated changes in a clean checkout.

`pnpm test` includes all three packaging suites. Use `pnpm verify` to run only those checks. Sign-in is packed and installed with `autoInstallPeers: false` in both `hoisted` and `isolated` layouts. Search is installed separately and loaded through its bundle patch without Sign-in.

The root archive reuses both standalone patches. With `DSH_INSTALL_DIR` set as below, `node --test tests/bundle.test.mjs` also boots the installed bundle in an isolated DSH context and checks the Sign-in service, both search providers and the Sign-in browser module. It does not use your active profile or start a server.

## Search runtime contract

Set `DSH_INSTALL_DIR` to the absolute directory of the installed `@deepseek-ai/dsh` package, not its executable or this repository. For a global npm install:

```sh
export DSH_INSTALL_DIR="$(npm root -g)/@deepseek-ai/dsh"
pnpm --filter dsh-codex-search test
```

Without this variable, the installed WebRuntime test is skipped. With it, the test checks provider registration, selection, routing, result limits and disposal using fixture backends. It does not make paid search requests.

## Sign-in Web smoke test

Use a disposable source fixture rather than a personal profile. Set `DSH_INSTALL_DIR` as above. In a POSIX shell:

```sh
fixture=$(mktemp -d)
mkdir -p "${fixture:?}/profiles/fixture"
touch "$fixture/profiles/fixture/cordis.patch.yml"
printf 'packages:\n  - .\nnodeLinker: isolated\nautoInstallPeers: false\n' > "$fixture/profiles/fixture/pnpm-workspace.yaml"
DSH_HOME="$fixture" pnpm stage-verify --dsh "$DSH_INSTALL_DIR/lib/bin.js" --source fixture --startup-only --browser
```

The script installs the packed plugin in a temporary Web profile, adds the keyless route to the empty patch and checks startup, host RPCs and model registration. `--startup-only` avoids starting OAuth. `--browser` also checks the signed-out settings card and enabled sign-in button. Use `CHROMIUM_EXECUTABLE_PATH` for a local Chromium binary, or omit `--browser` for host checks only. To refresh the packaged screenshot, append `--screenshot assets/screenshot-settings.png`; the path is relative to `packages/oauth`.

The script removes its staging home on success unless `--keep` is set. The source fixture is separate; remove the empty fixture files and directory after use. Do not publish staging data or session URLs.

## Optional live checks

These checks involve external services and may consume quota. Run them only in a profile intended for testing.

- **Sign-in:** Follow the [setup guide](../installation/INSTALL.en.md). Check the card after authorization, then send a model request separately to verify the route. A stored credential alone does not prove model access.
- **Search:** Note the current search provider. Select **Automatic (Codex-aware)**, use an `openai-codex` chat and request one `web_search` for a public query. Check the tool result for the **Codex Web Search** label and source URLs, then restore the original selection. Do not change web fetch.

The automated checks do not establish live ChatGPT authorization, model access, paid DeepSeek search availability or Desktop UI behavior.
