import { describe, it, expect } from 'vitest'
import {
  computeResizeMove,
  getGridUnits,
  type ResizeMoveConfig,
  type ResizeHandleDir
} from '../resize'
import type { GridItem } from '../../types'

const config: ResizeMoveConfig = {
  cols: 12,
  rowHeight: 60,
  gap: 16,
  containerPadding: [0, 0],
  containerWidth: 1200
}
const units = getGridUnits(config)

function resizeByGridUnits(
  handle: ResizeHandleDir | null,
  dxGrid: number,
  dyGrid: number,
  opts: { layout?: GridItem[]; item?: GridItem } = {}
) {
  const item = opts.item ?? { id: 'r', x: 2, y: 2, w: 3, h: 3 }
  const layout = opts.layout ?? [item]
  return computeResizeMove({
    pointer: { x: dxGrid * units.gridUnitW, y: dyGrid * units.gridUnitH },
    startPos: { x: 0, y: 0 },
    startSize: { w: item.w, h: item.h },
    originalPos: { x: item.x, y: item.y },
    resizedItemId: item.id,
    resizeHandle: handle,
    layout,
    config
  })
}

describe('computeResizeMove', () => {
  it('keeps the other dimension when a corner is blocked on one axis', () => {
    const item = { id: 'a', x: 0, y: 0, w: 2, h: 2 }
    const fixed = { id: 'fixed', x: 2, y: 1, w: 1, h: 1, static: true }
    const result = resizeByGridUnits('se', 1, 0, { item, layout: [item, fixed] })
    expect(result?.layout).toEqual([item, fixed])
  })

  it('returns null when the resized item does not exist', () => {
    const result = computeResizeMove({
      pointer: { x: 0, y: 0 },
      startPos: { x: 0, y: 0 },
      startSize: { w: 1, h: 1 },
      originalPos: { x: 0, y: 0 },
      resizedItemId: 'missing',
      resizeHandle: 'se',
      layout: [{ id: 'r', x: 0, y: 0, w: 1, h: 1 }],
      config
    })
    expect(result).toBeNull()
  })

  it('returns null geometry untouched when handle is null', () => {
    const result = resizeByGridUnits(null, 2, 2)
    expect(result).not.toBeNull()
    expect(result!.geometry).toMatchObject({ x: 2, y: 2, w: 3, h: 3 })
  })

  describe('per-handle geometry', () => {
    it('se grows width and height', () => {
      expect(resizeByGridUnits('se', 2, 2)!.geometry).toMatchObject({ x: 2, y: 2, w: 5, h: 5 })
    })
    it('se shrinks to minimum 1x1', () => {
      expect(resizeByGridUnits('se', -10, -10)!.geometry).toMatchObject({ w: 1, h: 1 })
    })
    it('e grows width only', () => {
      expect(resizeByGridUnits('e', 2, 0)!.geometry).toMatchObject({ y: 2, w: 5, h: 3 })
    })
    it('s grows height only', () => {
      expect(resizeByGridUnits('s', 0, 2)!.geometry).toMatchObject({ x: 2, w: 3, h: 5 })
    })
    it('w moves x right and shrinks width', () => {
      expect(resizeByGridUnits('w', 2, 0)!.geometry).toMatchObject({ x: 4, w: 1 })
    })
    it('w clamps delta to startSize-1', () => {
      expect(resizeByGridUnits('w', 10, 0)!.geometry).toMatchObject({ x: 4, w: 1 })
    })
    it('n moves y down and shrinks height', () => {
      expect(resizeByGridUnits('n', 0, 2)!.geometry).toMatchObject({ y: 4, h: 1 })
    })
    it('sw moves x and grows height', () => {
      expect(resizeByGridUnits('sw', 2, 2)!.geometry).toMatchObject({ x: 4, w: 1, h: 5 })
    })
    it('ne moves y and grows width', () => {
      expect(resizeByGridUnits('ne', 2, 2)!.geometry).toMatchObject({ y: 4, w: 5, h: 1 })
    })
    it('nw moves x and y, shrinks both', () => {
      expect(resizeByGridUnits('nw', 2, 2)!.geometry).toMatchObject({ x: 4, y: 4, w: 1, h: 1 })
    })
  })

  describe('constraints', () => {
    it('clamps width to grid columns', () => {
      const r = resizeByGridUnits('e', 50, 0)!
      expect(r.geometry.x + r.geometry.w).toBeLessThanOrEqual(config.cols)
    })
    it('respects maxW', () => {
      const item: GridItem = { id: 'r', x: 2, y: 2, w: 3, h: 3, maxW: 4 }
      expect(resizeByGridUnits('e', 50, 0, { item })!.geometry.w).toBe(4)
    })
    it('respects minW', () => {
      const item: GridItem = { id: 'r', x: 2, y: 2, w: 3, h: 3, minW: 2 }
      expect(resizeByGridUnits('e', -10, 0, { item })!.geometry.w).toBe(2)
    })
    it('respects maxH', () => {
      const item: GridItem = { id: 'r', x: 2, y: 2, w: 3, h: 3, maxH: 4 }
      expect(resizeByGridUnits('s', 0, 50, { item })!.geometry.h).toBe(4)
    })
    it('respects minH', () => {
      const item: GridItem = { id: 'r', x: 2, y: 2, w: 3, h: 3, minH: 2 }
      expect(resizeByGridUnits('s', 0, -10, { item })!.geometry.h).toBe(2)
    })
    it('reports pixel size and position', () => {
      const r = resizeByGridUnits('se', 1, 1)!
      expect(r.pixel.size.w).toBeGreaterThan(0)
      expect(r.pixel.pos.x).toBeGreaterThanOrEqual(0)
    })

    it('uses an explicit margin instead of gap when provided', () => {
      const marginConfig: ResizeMoveConfig = { ...config, margin: [10, 20] }
      const u = getGridUnits(marginConfig)
      expect(u.gridUnitW).toBeCloseTo(u.colWidth + 10, 5)
      expect(u.gridUnitH).toBe(config.rowHeight + 20)

      const r = computeResizeMove({
        pointer: { x: u.gridUnitW * 2, y: u.gridUnitH * 2 },
        startPos: { x: 0, y: 0 },
        startSize: { w: 3, h: 3 },
        originalPos: { x: 2, y: 2 },
        resizedItemId: 'r',
        resizeHandle: 'se',
        layout: [{ id: 'r', x: 2, y: 2, w: 3, h: 3 }],
        config: marginConfig
      })!
      expect(r.geometry).toMatchObject({ w: 5, h: 5 })
    })
  })

  describe('static-item collision resolution', () => {
    const itemR: GridItem = { id: 'r', x: 2, y: 2, w: 3, h: 3 }

    it('se: clamps width and height against a static item to the lower-right', () => {
      const layout: GridItem[] = [itemR, { id: 's', x: 4, y: 4, w: 2, h: 2, static: true }]
      const r = resizeByGridUnits('se', 4, 4, { item: itemR, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.w).toBeLessThanOrEqual(2)
      expect(r.geometry.h).toBeLessThanOrEqual(2)
    })

    it('se: only height clamps when static shares the same x', () => {
      const layout: GridItem[] = [itemR, { id: 's', x: 2, y: 6, w: 3, h: 2, static: true }]
      const r = resizeByGridUnits('se', 4, 5, { item: itemR, layout })!
      expect(r.isColliding).toBe(true)
    })

    it('e: clamps width against a static item to the right', () => {
      const layout: GridItem[] = [itemR, { id: 's', x: 6, y: 2, w: 2, h: 3, static: true }]
      const r = resizeByGridUnits('e', 6, 0, { item: itemR, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.x + r.geometry.w).toBeLessThanOrEqual(6)
    })

    it('s: clamps height against a static item below', () => {
      const layout: GridItem[] = [itemR, { id: 's', x: 2, y: 6, w: 3, h: 2, static: true }]
      const r = resizeByGridUnits('s', 0, 6, { item: itemR, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.y + r.geometry.h).toBeLessThanOrEqual(6)
    })

    it('w: stops at the right edge of a static item to the left', () => {
      const item: GridItem = { id: 'r', x: 4, y: 2, w: 4, h: 3 }
      const layout: GridItem[] = [item, { id: 's', x: 1, y: 2, w: 2, h: 3, static: true }]
      const r = resizeByGridUnits('w', -3, 0, { item, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.x).toBe(3)
    })

    it('n: stops at the bottom edge of a static item above', () => {
      const item: GridItem = { id: 'r', x: 2, y: 4, w: 3, h: 4 }
      const layout: GridItem[] = [item, { id: 's', x: 2, y: 1, w: 3, h: 2, static: true }]
      const r = resizeByGridUnits('n', 0, -3, { item, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.y).toBe(3)
    })

    it('sw: resolves left move and height against a static item', () => {
      const item: GridItem = { id: 'r', x: 4, y: 2, w: 4, h: 3 }
      const layout: GridItem[] = [
        item,
        { id: 's', x: 2, y: 2, w: 2, h: 3, static: true },
        { id: 's2', x: 4, y: 6, w: 4, h: 2, static: true }
      ]
      const r = resizeByGridUnits('sw', 3, 5, { item, layout })!
      expect(r.isColliding).toBe(true)
    })

    it('ne: resolves width and up move against static items', () => {
      const item: GridItem = { id: 'r', x: 2, y: 4, w: 3, h: 4 }
      const layout: GridItem[] = [
        item,
        { id: 's', x: 6, y: 4, w: 2, h: 4, static: true },
        { id: 's2', x: 2, y: 2, w: 3, h: 2, static: true }
      ]
      const r = resizeByGridUnits('ne', 6, 3, { item, layout })!
      expect(r.isColliding).toBe(true)
    })

    it('nw: resolves both left and up moves against a static item', () => {
      const item: GridItem = { id: 'r', x: 4, y: 4, w: 4, h: 4 }
      const layout: GridItem[] = [item, { id: 's', x: 2, y: 2, w: 2, h: 2, static: true }]
      const r = resizeByGridUnits('nw', -3, -3, { item, layout })!
      expect(r.isColliding).toBe(true)
      expect(r.geometry.x).toBe(4)
      expect(r.geometry.y).toBe(4)
    })
  })
})

describe('resize delivery', () => {
  const tile = { id: 'a', x: 0, y: 0, w: 1, h: 1 }
  const neighbor = { ...tile, id: 'b', x: 1 }
  function grow(overrides: Partial<ResizeMoveConfig>, item = tile, other: GridItem = neighbor) {
    return computeResizeMove({
      pointer: { x: units.gridUnitW, y: 0 },
      startPos: { x: 0, y: 0 }, startSize: item, originalPos: item,
      resizedItemId: item.id, resizeHandle: 'e', layout: [item, other],
      config: { ...config, ...overrides }
    })
  }
  it('pushes a movable neighbor without compaction and rejects an overflowing push', () => {
    expect(grow({compactType: null})?.layout).toEqual([{...tile, w: 2}, {...neighbor, y: 1}])
    expect(grow({maxRows: 1})).toBeNull()
  })
  it('keeps the west edge fixed at the right boundary', () => {
    const last = { ...tile, x: 11 }
    expect(grow({}, last)?.geometry).toEqual({x: 11, y: 0, w: 1, h: 1})
  })
  it('rejects impossible dimensions and obstacles closer than the minimum width', () => {
    const wide = { ...tile, minW: 2 }
    expect(grow({cols: 1}, wide)).toBeNull()
    expect(grow({}, wide, {...neighbor, static: true})).toBeNull()
    expect(grow({maxRows: 0})).toBeNull()
  })
})
