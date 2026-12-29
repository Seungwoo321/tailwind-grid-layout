import console from 'node:console'
import process from 'node:process'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build, preview } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import { chromium, expect } from '@playwright/test'

const adapters = ['react', 'vue', 'svelte', 'angular']
const tmp = resolve('.local/tmp')
const archives = join(tmp, 'packages')
const packages = ['core', ...adapters]

function unpack(root) {
  const files = readdirSync(archives).filter(file => file.endsWith('.tgz'))
  assert.equal(files.length, packages.length, 'Run pnpm pack:check first')
  for (const name of packages) {
    const matches = files.filter(file => file.startsWith('tailwind-grid-layout-' + name + '-'))
    assert.equal(matches.length, 1, name)
    const dir = join(root, 'node_modules/@tailwind-grid-layout', name)
    mkdirSync(dir, { recursive: true })
    execFileSync('tar', ['-xzf', join(archives, matches[0]), '--strip-components=1', '-C', dir])
  }
}

async function move(page, target, dx = 80, dy = 64) {
  await target.hover()
  const { x, y, width, height } = await target.boundingBox()
  await page.mouse.down()
  await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 8 })
  await page.mouse.up()
}

async function touchMove(session, target, dx = 80, dy = 64) {
  const { x, y, width, height } = await target.boundingBox()
  const dispatch = (type, fraction) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{
      x: x + width / 2 + fraction * dx,
      y: y + height / 2 + fraction * dy
    }]
  })
  await dispatch('touchStart', 0)
  for (let step = 1; step <= 8; step++) await dispatch('touchMove', step / 8)
  await dispatch('touchEnd', 1)
}

async function checkGrid(page, name, touch) {
  const gesture = touch ? touchMove.bind(null, touch) : move.bind(null, page)
  const host = page.locator('#' + name)
  const tile = host.locator('[data-grid-id="Revenue"]')
  const fixed = host.locator('[data-grid-id="Fixed"]')
  await expect(fixed.locator('.tile')).toHaveText('Fixed')
  await expect(tile.locator('.tile')).toHaveText('Revenue')
  await expect(tile).toHaveCSS('position', 'absolute')

  let revision = null
  async function verify(stage, box, layout) {
    await expect.poll(async () => tile.evaluate(element => {
      const rect = element.getBoundingClientRect()
      const origin = element.closest('section > [id]').getBoundingClientRect()
      return [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height]
    }), { message: name + ' ' + stage }).toEqual(box)
    const bounds = await host.boundingBox()
    await expect.poll(() => fixed.boundingBox()).toEqual({
      x: bounds.x + 336, y: bounds.y + 80, width: 144, height: 112
    })
    if (layout) {
      await expect.poll(() => host.getAttribute('data-revision'), { message: name + ' ' + stage }).not.toBe(revision)
      const items = JSON.parse(await host.getAttribute('data-layout'))
      expect(items, name + ' ' + stage).toEqual([
        expect.objectContaining({ id: 'Revenue', ...layout }),
        expect.objectContaining({ id: 'Fixed', x: 4, y: 1, w: 2, h: 2, static: true })
      ])
    }
    revision = await host.getAttribute('data-revision')
    console.log(JSON.stringify({ name, input: touch ? 'touch' : 'mouse', stage, box, layout }))
  }

  await verify('initial', [16, 16, 144, 48])
  await gesture(tile)
  await verify('drag', [96, 80, 144, 48], { x: 1, y: 1, w: 2, h: 1 })
  const handle = tile.getByTestId('resize-handle-se')
  await expect(handle).toHaveCSS('background-image', /data:image\/svg/)
  await handle.evaluate(async element => {
    const view = element.ownerDocument.defaultView
    const icon = new view.Image()
    icon.src = view.getComputedStyle(element).backgroundImage.slice(5, -2)
    await icon.decode()
  })
  await gesture(handle)
  await verify('resize', [96, 80, 224, 112], { x: 1, y: 1, w: 3, h: 2 })
  if (touch) return
  await gesture(tile, 80, 0)
  await verify('blocked drag', [96, 80, 224, 112], { x: 1, y: 1, w: 3, h: 2 })
  await gesture(handle, 80, 0)
  await verify('blocked resize', [96, 80, 224, 112], { x: 1, y: 1, w: 3, h: 2 })
  await gesture(handle, 0)
  await verify('maxRows', [96, 80, 224, 112], { x: 1, y: 1, w: 3, h: 2 })
}

const root = mkdtempSync(join(tmp, 'browser-'))
const config = { root, configFile: false, logLevel: 'warn', envFile: false }
let server
let browser
try {
  process.env.TMPDIR = root
  cpSync('scripts/browser-fixture', root, { recursive: true })
  unpack(root)
  const result = await build({
    ...config,
    plugins: [svelte({ configFile: false }), tailwindcss()],
    build: {
      target: 'es2022',
      rollupOptions: {
        preserveEntrySignatures: 'strict',
        output: { preserveModules: true, entryFileNames: 'assets/[hash].js' }
      }
    }
  })
  const modules = result.output.flatMap(chunk => chunk.moduleIds ?? [])
  for (const name of packages) {
    const prefix = join(root, 'node_modules/@tailwind-grid-layout', name) + '/'
    assert(modules.some(id => id.startsWith(prefix)), 'Missing packed module ' + name)
  }
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1160, height: 840 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  assert.deepEqual(errors, [])
  for (const name of adapters) await checkGrid(page, name)
  await page.reload()
  const touch = await page.context().newCDPSession(page)
  for (const name of adapters) await checkGrid(page, name, touch)
  await page.screenshot({ path: join(tmp, 'grid-preview.png') })
  assert.deepEqual(errors, [])
} finally {
  try {
    await Promise.all([browser?.close(), server?.close()])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
