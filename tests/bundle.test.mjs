import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const json = async file => JSON.parse(await readFile(file, 'utf8'))

test('the root archive installs both plugins without a build or private host SDKs', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-codex-bundle-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const packed = JSON.parse(execFileSync('npm', [
    'pack', '--ignore-scripts', '--json', '--cache', join(dir, 'cache'), '--pack-destination', dir,
  ], { cwd: new URL('../', import.meta.url), encoding: 'utf8' }))
  const [archive] = Object.values(packed)
  const fixture = join(dir, 'package.json')
  await writeFile(fixture, JSON.stringify({
    private: true,
    dependencies: { 'dsh-codex': `file:./${archive.filename}` },
    dsh: { profile: { bundles: ['dsh-codex'] } },
  }))
  await writeFile(join(dir, 'pnpm-workspace.yaml'), 'packages: ["."]\nautoInstallPeers: false\n')
  execFileSync('pnpm', ['install', '--offline', '--ignore-scripts'], { cwd: dir, stdio: 'pipe' })

  const resolve = createRequire(fixture).resolve
  const pkg = await json(resolve('dsh-codex/package.json'))
  assert.doesNotMatch(await readFile(join(dir, 'pnpm-lock.yaml'), 'utf8'), /^  ['"]?@deepseek-ai\//m)
  for (const lang of ['en', 'zh']) {
    const { meta } = await json(resolve(`dsh-codex/locale/${lang}.json`))
    assert.ok(meta.title && meta.description)
  }
  assert.match(await readFile(resolve('dsh-codex/icon'), 'utf8'), /<svg /)
  const root = join(dir, 'node_modules/dsh-codex')
  assert.deepEqual(pkg.dsh.bundle.patch, ['./packages/oauth/cordis.patch.yml', './packages/search/cordis.patch.yml'])
  for (const id of ['oauth', 'search']) {
    const base = join(root, 'packages', id)
    const plugin = await json(join(base, 'package.json'))
    assert.equal(plugin.engines.dsh, pkg.engines.dsh)
    const patch = await readFile(join(base, plugin.dsh.bundle.patch), 'utf8')
    assert.match(patch, new RegExp(`- id: codex-${id}\\s+name: `))
    const entry = patch.match(/^\s*name: (\S+)$/m)[1]
    assert.ok((await readFile(join(base, entry))).length)
    if (id === 'oauth') {
      assert.deepEqual(pkg.peerDependencies, plugin.peerDependencies)
      assert.match(await readFile(join(base, plugin.exports['./client']), 'utf8'), /__ModuleLoader__\.load/)
    }
  }

  await t.test('DSH loads both entries and discovers the nested Sign-in client', {
    skip: !process.env.DSH_INSTALL_DIR && 'Set DSH_INSTALL_DIR to the DSH CLI installation',
  }, async () => {
    const anchor = join(process.env.DSH_INSTALL_DIR, 'package.json')
    const host = createRequire(anchor)
    const app = host('@deepseek-ai/dsh-app-boot')
    const { ClientModuleRegistry } = host('@deepseek-ai/dsh-client-modules')
    const { WebRuntime } = host('@deepseek-ai/dsh-web')
    const profile = app.loadProfileDirectory('dsh', dir, anchor)
    assert.deepEqual(profile.skippedBundles, [])
    const resolution = await app.createRuntimeResolution({ installAnchor: anchor, profile, home: dir })
    const config = join(dir, 'cordis.yml')
    await writeFile(config, '[]\n')
    const ctx = await app.boot('dsh', config, profile.layers[0].patches, ctx => {
      new app.PluginPackages(ctx, { resolution })
      new WebRuntime(ctx, { searchProvider: { get: () => undefined }, fetchProvider: { get: () => undefined } })
    }, pathToFileURL(anchor).href)
    try {
      assert.ok(ctx.get('codexAuth'))
      assert.deepEqual(ctx.web.listProviders().search.map(p => p.id), ['codex-search', 'codex-search-auto'])
      const registry = new ClientModuleRegistry(ctx)
      assert.deepEqual(registry.graph().entries.map(row => row.id), ['dsh-codex-oauth'])
    } finally {
      await ctx.fiber.dispose()
    }
  })
})
