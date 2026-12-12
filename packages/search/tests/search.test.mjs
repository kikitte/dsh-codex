import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Writable } from 'node:stream'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { apply, automaticProvider, name } from 'dsh-codex-search'
import { parseSearch, search } from '../src/codex.js'

const completed = { type: 'turn.completed' }
const searched = results => ({ type: 'item.completed', item: { type: 'web_search', action: { type: 'search' }, results } })
const stream = (...events) => events.map(event => JSON.stringify(event)).join('\n') + '\n'
const source = { type: 'text_result', title: ' Example\n Domain ', url: 'https://example.com', snippet: 'Page' }

test('two separate native choices; no fetch provider or config writes; both stop on unload', async () => {
  const providers = []
  let dispose
  apply({ inject(keys, mount) {
    assert.deepEqual(keys, ['web'])
    mount({ effect(setup) { dispose = setup() }, web: { registerSearchProvider(p) { providers.push(p) } } })
  } })
  assert.deepEqual(providers.map(p => p.id), ['codex-search', 'codex-search-auto'])
  assert.deepEqual(providers.map(p => p.title), ['Codex Web Search', 'Automatic (Codex-aware)'])
  const require = createRequire(import.meta.url)
  assert.equal(require('dsh-codex-search/package.json').name, `dsh-${name}`)
  const patch = readFileSync(require.resolve('dsh-codex-search/cordis.patch.yml'), 'utf8')
  assert.equal(patch.match(/^\s*- id: (\S+)$/m)?.[1], name)
  assert.equal(providers[0].id, name)
  assert.equal(require('dsh-codex-search/locale/en.json').meta.title, providers[0].title)
  assert.equal(require('dsh-codex-search/locale/zh.json').meta.title, 'Codex 网页搜索')
  assert.ok(existsSync(require.resolve('dsh-codex-search/icon')))
  assert.ok(providers.every(p => p.available()))
  dispose()
  for (const provider of providers) {
    assert.equal(provider.available(), false)
    assert.equal(await provider.ready(), false)
  }
  await assert.rejects(providers[0].search({ query: 'test' }), { code: 'WEB_ABORTED' })
  await assert.rejects(providers[1].search({ query: 'test' }), { name: 'AbortError' })
})

function routerFixture() {
  const calls = []
  function backend(id) {
    return {
      id, available: () => true,
      async ready(route) { calls.push([id, 'ready', route]); return true },
      async search(request, signal) { calls.push([id, 'search', request, signal]); return { sources: [], content: id, truncated: false } },
    }
  }
  const codex = backend('codex-search')
  const messages = backend('deepseek-official')
  const api = backend('deepseek-search-api')
  const registry = new Map([[messages.id, messages], [api.id, api]])
  const web = Object.freeze({ searchProviders: registry })
  const router = automaticProvider(web, codex, new AbortController().signal)
  return { router, calls, codex, messages, api, registry }
}

test('readiness and execution follow the calling route on each concurrent request', async () => {
  const { router, calls, codex, messages, api } = routerFixture()
  const routes = [
    ['openai-codex', codex], ['deepseek-account', messages], ['deepseek-official', messages],
    ['openai', api], ['custom-codex', api], [undefined, api], ['openai-codex', codex],
  ]
  await Promise.all(routes.map(async ([route]) => assert.equal(await router.ready(route), true)))
  assert.deepEqual(calls.splice(0), routes.map(([route, backend]) => [backend.id, 'ready', route]))
  const signal = new AbortController().signal
  const requests = routes.map(([llmProvider]) => Object.freeze({ query: 'test', maxResults: 2, llmProvider }))
  const results = await Promise.all(requests.map(request => router.search(request, signal)))
  assert.deepEqual(results.map(r => r.content), routes.map(([, backend]) => backend.id))
  assert.equal(calls.length, requests.length)
  calls.forEach((call, i) => { assert.equal(call[2], requests[i]); assert.equal(call[3], signal) })
})

test('missing credentials and execution failures never trigger a second provider', async () => {
  const { router, calls, codex, api, messages } = routerFixture()
  for (const [route, provider] of [['openai-codex', codex], ['deepseek-account', messages], ['other', api]]) {
    provider.ready = async () => false
    assert.equal(await router.ready(route), false)
    const quota = new Error('quota exceeded')
    provider.search = async () => { throw quota }
    await assert.rejects(router.search({ llmProvider: route }), err => err === quota)
  }
  assert.deepEqual(calls, [])
})

test('native provider replacement is visible immediately, missing or redirected registrations fail closed', async () => {
  const { router, registry, messages, calls } = routerFixture()
  const request = { query: 'test', llmProvider: 'deepseek-account' }
  registry.delete(messages.id)
  assert.equal(await router.ready(request.llmProvider), true)
  await assert.rejects(router.search(request), { code: 'WEB_PROVIDER_UNAVAILABLE' })
  for (const invalid of [router, { ...messages, available: () => false }]) {
    registry.set(messages.id, invalid)
    await assert.rejects(router.search(request), { code: 'WEB_PROVIDER_UNAVAILABLE' })
  }
  registry.set(messages.id, messages)
  await assert.rejects(router.search(request, AbortSignal.abort()), { name: 'AbortError' })
  assert.deepEqual(calls, [])
  assert.equal((await router.search(request)).content, messages.id)
  assert.equal(registry.get(messages.id), messages)
})

test('an incompatible host registry only affects native routes', async () => {
  const { codex, registry } = routerFixture()
  for (const searchProviders of [undefined, new Proxy(registry, {})]) {
    const router = automaticProvider({ searchProviders }, codex, new AbortController().signal)
    await assert.rejects(router.search({ query: 'test' }), { code: 'WEB_PROVIDER_UNAVAILABLE' })
    assert.equal((await router.search({ llmProvider: 'openai-codex' })).content, codex.id)
  }
})

test('installed WebRuntime: provider picker, routing, result cap, built-in selection and unload', {
  skip: !process.env.DSH_INSTALL_DIR && 'Set DSH_INSTALL_DIR to the DSH CLI installation',
}, async t => {
  const host = createRequire(`${process.env.DSH_INSTALL_DIR}/package.json`)
  const { Context } = await import(pathToFileURL(host.resolve('@deepseek-ai/cordis')))
  const { WebRuntime } = await import(pathToFileURL(host.resolve('@deepseek-ai/dsh-web')))
  const ctx = new Context()
  t.after(() => ctx.fiber.dispose())
  let selection = 'codex-search-auto'
  new WebRuntime(ctx, { searchProvider: { get: () => selection }, fetchProvider: { get: () => undefined } })
  for (const id of ['deepseek-official', 'deepseek-search-api']) {
    ctx.web.registerSearchProvider({
      id, available: () => true, ready: async route => route !== 'not-ready',
      search: async () => ({ content: id, sources: [{ url: 'https://example.org/1' }, { url: 'https://example.org/2' }], truncated: false }),
    })
  }
  const fiber = ctx.plugin({ apply })
  await setImmediate()
  assert.deepEqual(ctx.web.listProviders().search.slice(2).map(p => p.title), ['Codex Web Search', 'Automatic (Codex-aware)'])
  assert.equal(await ctx.web.searchReady('not-ready'), false)
  for (const [llmProvider, expected] of [['deepseek-account', 'deepseek-official'], ['other', 'deepseek-search-api']]) {
    const result = await ctx.web.search({ llmProvider, query: 'fixture', maxResults: 1 })
    assert.equal(result.content, expected)
    assert.equal(result.sources.length, 1)
    assert.equal(result.truncated, true)
  }
  selection = undefined
  assert.equal((await ctx.web.search({ llmProvider: 'openai-codex', query: 'fixture' })).content, 'deepseek-search-api')
  await fiber.dispose()
  assert.equal(ctx.web.listProviders().search.length, 2)
})

test('accept only native results; normalize and deduplicate safe URLs', () => {
  const invalid = ['javascript:alert(0)', 'file:///tmp/path', 'https://private@example.com', 'bad']
  const result = parseSearch(stream(searched([source, ...invalid.map(url => ({ ...source, url }))]),
    searched([{ ...source, url: 'https://example.com/' }, { type: 'image_result', url: 'https://img.example' }]), completed))
  assert.equal(result.content, 'Codex Web Search')
  assert.deepEqual(result.sources, [{ title: 'Example Domain', url: 'https://example.com/', snippet: 'Page' }])
  assert.deepEqual(parseSearch(stream(searched([]), completed)).sources, [])
})

test('never turn model prose, incomplete searches or failed streams into results', () => {
  const message = { type: 'item.completed', item: { type: 'agent_message', text: 'https://example.com' } }
  for (const response of [stream(message, completed), stream(searched(null), completed), stream(searched([source])),
    stream(searched([source]), { type: 'turn.failed' }), 'not json']) {
    assert.throws(() => parseSearch(response), { code: 'WEB_PROVIDER_ERROR' })
  }
})

test('API-key CLI status is rejected before execution', async () => {
  let count = 0
  const login = async () => { count++; return { stdout: '', stderr: 'Logged in using an API key' } }
  await assert.rejects(search({ query: 'example' }, undefined, login), { code: 'WEB_PROVIDER_CREDENTIAL_MISSING' })
  assert.equal(count, 1)
})

test('stdin only, no inherited API key, temporary cwd cleaned on success and failure', async () => {
  const query = 'test --profile "other"\n$(echo test)'
  for (const fail of [false, true]) {
    let directory, input = ''
    function run(command, args, options) {
      assert.equal(command, 'codex')
      if (args.includes('login')) return Promise.resolve({ stdout: '', stderr: 'Logged in using ChatGPT\n' })
      directory = options.cwd
      assert.ok(existsSync(directory))
      assert.equal(options.env.OPENAI_API_KEY, undefined)
      assert.equal(options.env.DSH_PROFILE, undefined)
      assert.ok(args.includes('--ignore-user-config') && args.includes('--ephemeral') && args.includes('read-only'))
      assert.ok(!args.join(' ').includes(query))
      const task = fail ? Promise.reject(new Error('private stderr')) : Promise.resolve({ stdout: stream(searched([source]), completed) })
      task.child = { stdin: new Writable({ write(chunk, _, next) { input += chunk; next() } }) }
      return task
    }
    const task = search({ query }, undefined, run)
    if (fail) await assert.rejects(task, error => error.code === 'WEB_PROVIDER_ERROR' && !error.message.includes('private'))
    else assert.equal((await task).sources.length, 1)
    assert.deepEqual(JSON.parse(input), { query })
    assert.equal(existsSync(directory), false)
  }
})
