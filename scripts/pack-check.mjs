import console from 'node:console'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const read = file => JSON.parse(readFileSync(file, 'utf8'))
const names = ['core', 'react', 'vue', 'svelte', 'angular']
const version = read('packages/core/package.json').version
const out = resolve('.local/tmp/packages')
mkdirSync(resolve('.local/tmp'), { recursive: true })
const tmp = mkdtempSync(resolve('.local/tmp/pack-'))
const archives = join(tmp, 'archives')
mkdirSync(archives)
try {
  for (const name of names) {
    const root = resolve('packages', name)
    const angular = name === 'angular'
    const source = angular ? join(root, 'dist') : root
    const pkg = read(join(source, 'package.json'))
    assert.equal(pkg.name, '@tailwind-grid-layout/' + name)
    assert.equal(pkg.version, version, 'Align all adapter versions with core')
    const stage = join(tmp, name)
    mkdirSync(stage)
    if (angular) cpSync(source, stage, { recursive: true })
    else cpSync(join(source, 'dist'), join(stage, 'dist'), { recursive: true })
    if (name !== 'core') {
      assert.equal(pkg.dependencies['@tailwind-grid-layout/core'], 'workspace:^')
      pkg.dependencies['@tailwind-grid-layout/core'] = '^' + version
    }
    delete pkg.scripts
    delete pkg.devDependencies
    writeFileSync(join(stage, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
    cpSync('LICENSE', join(stage, 'LICENSE'))
    cpSync(join(root, 'README.md'), join(stage, 'README.md'))
    const [packed] = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', archives], { cwd: stage, encoding: 'utf8' }))
    const dir = join(tmp, 'node_modules', pkg.name)
    mkdirSync(dir, { recursive: true })
    execFileSync('tar', ['-xzf', join(archives, packed.filename), '--strip-components=1', '-C', dir])
    const manifest = read(join(dir, 'package.json'))
    assert(!JSON.stringify(manifest).includes('workspace:'), packed.filename)
    const entry = manifest.exports['.']
    assert(entry.types && (entry.import || entry.default), pkg.name)
    for (const file of Object.values(entry)) assert(existsSync(join(dir, file)), pkg.name + ' missing ' + file)
    assert(!packed.files.some(({ path }) => /(__tests__|\.test\.|\.env)/.test(path)), packed.filename)
    if (entry.require) {
      const cjs = createRequire(join(tmp, 'consumer.cjs'))(pkg.name)
      const esm = await import(pathToFileURL(join(dir, entry.import)))
      for (const key of name === 'core' ? ['getPixelPosition', 'compactLayout'] : ['GridContainer', 'ResizeHandle']) {
        assert(cjs[key] && esm[key], pkg.name + ' missing ' + key)
      }
    }
    console.log(packed.filename, packed.integrity)
  }
  const imports = names.map(name => 'import { ' + ({core: 'getPixelPosition', angular: 'GridContainerComponent'}[name] ?? 'GridContainer') + ' as ' + name + ' } from "@tailwind-grid-layout/' + name + '"')
  imports.push('import type { GridItem } from "@tailwind-grid-layout/core"')
  imports.push('const tile: GridItem = { id: "Revenue", x: 0, y: 0, w: 2, h: 1 }')
  imports.push('const props: import("svelte").ComponentProps<typeof svelte> = { items: [tile] }')
  for (const name of names.slice(1)) {
    imports.push('const ' + name + 'Tile: import("@tailwind-grid-layout/' + name + '").GridItem = tile')
  }
  writeFileSync(join(tmp, 'consumer.ts'), imports.join('\n'))
  execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit', '--target', 'ES2022', '--moduleResolution', 'bundler', '--module', 'ESNext', '--strict', '--types', 'node', join(tmp, 'consumer.ts')], { stdio: 'inherit' })
  rmSync(out, { recursive: true, force: true })
  renameSync(archives, out)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
