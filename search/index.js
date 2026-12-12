import { isMap } from 'node:util/types'
import { hasChatGPTLogin, search } from './codex.js'

export const name = 'codex-search'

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

function backendId(route) {
  if (route === 'openai-codex') return name
  return route === 'deepseek-official' || route === 'deepseek-account'
    ? 'deepseek-official' : 'deepseek-search-api'
}

export function automaticProvider(web, codex, lifetime) {
  const select = id => id === name ? codex : nativeProvider(web, id)

  return {
    id: `${name}-auto`,
    title: 'Automatic (Codex-aware)',
    description: {
      en: 'The openai-codex route uses your local Codex CLI’s ChatGPT plan. DeepSeek official and account routes use server-side search. All other routes use the DeepSeek Search API, which may incur charges. No fallback between providers.',
      zh: 'openai-codex 路由使用本机 Codex CLI 的 ChatGPT 订阅；DeepSeek 官方或账号路由使用服务端搜索；其他路由使用可能收费的 DeepSeek 搜索 API。失败时不会切换搜索服务。',
    },
    available: () => !lifetime.aborted,
    async ready(route) {
      if (lifetime.aborted) return false
      // Like DSH, expose selection errors at execution, not as missing credentials.
      return await select(backendId(route))?.ready?.(route) ?? true
    },
    async search(request, signal) {
      lifetime.throwIfAborted()
      signal?.throwIfAborted()
      const id = backendId(request.llmProvider)
      const provider = select(id)
      if (!provider) {
        const error = new Error(`Automatic (Codex-aware) cannot access "${id}". Check the installed DeepSeek providers and DSH version.`)
        throw Object.assign(error, { code: 'WEB_PROVIDER_UNAVAILABLE' })
      }
      return provider.search(request, signal)
    },
  }
}

export function apply(ctx) {
  ctx.inject(['web'], scoped => {
    const lifetime = new AbortController()
    scoped.effect(() => () => lifetime.abort(), 'Stop outstanding Codex searches')
    const codex = {
      id: name,
      title: 'Codex Web Search',
      description: {
        en: 'Each query goes to Codex and uses your ChatGPT plan. Sign in with ChatGPT in the local Codex CLI, not in Harness. No API key fallback.',
        zh: '每个查询都会发送到 Codex 并使用 ChatGPT 订阅额度。请在本机 Codex CLI 中使用 ChatGPT 登录，而非在 Harness 中登录。不会回退到 API 密钥。',
      },
      available: () => !lifetime.signal.aborted,
      ready: () => hasChatGPTLogin(lifetime.signal),
      search: (request, signal) => search(request, signal
        ? AbortSignal.any([lifetime.signal, signal]) : lifetime.signal),
    }
    scoped.web.registerSearchProvider(codex)
    scoped.web.registerSearchProvider(automaticProvider(scoped.web, codex, lifetime.signal))
  })
}
