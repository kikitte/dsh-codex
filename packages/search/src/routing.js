import { isMap } from 'node:util/types'

// RC1's listProviders() returns metadata only, and web.search() would call
// this router again. Read the live provider without replacing the registry,
// caching a stale registration, or accepting another router's registry proxy.
function nativeProvider(web, id) {
  const registry = web.searchProviders
  const provider = isMap(registry) ? registry.get(id) : undefined
  if (provider?.id !== id || typeof provider.search !== 'function' ||
      typeof provider.available !== 'function' || !provider.available()) return undefined
  return provider
}

function backendId(route, codexId) {
  if (route === 'openai-codex') return codexId
  return route === 'deepseek-official' || route === 'deepseek-account'
    ? 'deepseek-official' : 'deepseek-search-api'
}

export function automaticProvider(web, codex, lifetime) {
  const select = id => id === codex.id ? codex : nativeProvider(web, id)

  return {
    id: `${codex.id}-auto`,
    title: 'Automatic (Codex-aware)',
    description: {
      en: 'The openai-codex route uses your local Codex CLI’s ChatGPT plan. DeepSeek official and account routes use server-side search. All other routes use the DeepSeek Search API, which may incur charges. No fallback between providers.',
      zh: 'openai-codex 路由使用本机 Codex CLI 的 ChatGPT 订阅；DeepSeek 官方或账号路由使用服务端搜索；其他路由使用可能收费的 DeepSeek 搜索 API。失败时不会切换搜索服务。',
    },
    available: () => !lifetime.aborted,
    async ready(route) {
      if (lifetime.aborted) return false
      // Like DSH, expose selection errors at execution, not as missing credentials.
      return await select(backendId(route, codex.id))?.ready?.(route) ?? true
    },
    async search(request, signal) {
      lifetime.throwIfAborted()
      signal?.throwIfAborted()
      const id = backendId(request.llmProvider, codex.id)
      const provider = select(id)
      if (!provider) {
        const error = new Error(`Automatic (Codex-aware) cannot access "${id}". Check the installed DeepSeek providers and DSH version.`)
        throw Object.assign(error, { code: 'WEB_PROVIDER_UNAVAILABLE' })
      }
      return provider.search(request, signal)
    },
  }
}
