import { hasChatGPTLogin, search } from './codex.js'
import { automaticProvider } from './routing.js'

export { automaticProvider }
export const name = 'codex-search'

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
