# Generate breakpoint layouts

After the [core build](../feature-map.md), run this from `packages/core` to exercise the package's own import and require exports in a fresh process.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const esm = await import('@tailwind-grid-layout/core')
const cjs = createRequire(import.meta.url)('@tailwind-grid-layout/core')
for (const api of [esm, cjs]) {
  const items = [{ id: 'a', x: 4, y: 0, w: 4, h: 2 }]
  const copies = api.generateLayouts(items, ['lg', 'sm'])
  const fitted = api.generateResponsiveLayouts(items, { lg: 12, sm: 3 })
  assert.deepEqual(copies.sm, items)
  assert.deepEqual(fitted.sm, [{ id: 'a', x: 0, y: 0, w: 3, h: 2 }])
  copies.sm[0].x = 1
  assert.deepEqual([items, copies.lg, fitted.lg].map(a => a[0].x), [4, 4, 4])
  assert.deepEqual(api.generateLayouts([], ['sm']), { sm: [] })
  assert.deepEqual(api.generateResponsiveLayouts([], { sm: 3 }), { sm: [] })
  console.log(api === esm ? 'ESM' : 'CJS', fitted.sm)
}
JS
```

Expect exit 0 and both ESM and CJS reporting tile a at x=0 with width 3. The assertions read back the original and sibling layouts after editing the small copy. Empty inputs retain an empty breakpoint. No state survives the process. For default breakpoint cases run `pnpm test layouts.test.ts` in the same directory.

In the [Storybook baseline](../feature-map.md), open **Utilities → Layout Utils → Generate Layouts**. Expand **View generated layouts** and compare the copied coordinates across breakpoints. In **Generate Responsive Layouts** shrink the grid to 850 px. The sidebar and main content must occupy separate rows above the footer. Check **Width Provider Demo** and **Measure Before Mount** at this width as well. Expect three distinct tiles in each grid. Refresh after each run.
