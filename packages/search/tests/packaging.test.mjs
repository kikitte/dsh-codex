import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

test('packed Search loads from its patch without OAuth or workspace dependencies', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'codex-search-pack-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const packed = JSON.parse(execFileSync('npm', [
    'pack', '--ignore-scripts', '--json', '--cache', join(cwd, 'cache'), '--pack-destination', cwd,
  ], { cwd: new URL('../', import.meta.url), encoding: 'utf8' }))
  const [archive] = Object.values(packed)
  await writeFile(join(cwd, 'package.json'), JSON.stringify({
    private: true, dependencies: { 'dsh-codex-search': `file:./${archive.filename}` },
  }))
  execFileSync('pnpm', ['install', '--offline', '--ignore-scripts'], { cwd, stdio: 'pipe' })

  const dir = join(cwd, 'node_modules/dsh-codex-search')
  const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  const patch = await readFile(join(dir, pkg.dsh.bundle.patch), 'utf8')
  const entry = patch.match(/^\s*name: (\S+)$/m)?.[1]
  assert.equal(entry, pkg.exports['.'])
  const plugin = await import(pathToFileURL(join(dir, entry)))
  assert.equal(plugin.name, 'codex-search')
  assert.equal(typeof plugin.apply, 'function')
  for (const file of ['icon.svg', 'locale/en.json', 'locale/zh.json', 'LICENSE']) {
    assert.ok((await readFile(join(dir, file))).length > 0, file)
  }
})
