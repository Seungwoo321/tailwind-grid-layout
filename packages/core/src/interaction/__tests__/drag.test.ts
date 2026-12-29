import { describe, it, expect } from 'vitest'
import { computeDragMove, type DragMoveConfig, type DragMoveInput } from '../drag'
import type { GridItem } from '../../types'

const baseConfig: DragMoveConfig = {
  cols: 12,
  rowHeight: 60,
  gap: 16,
  containerPadding: [0, 0],
  containerWidth: 1200,
  preventCollision: false,
  allowOverlap: false,
  isBounded: false,
  compactType: 'vertical'
}

const baseLayout: GridItem[] = [
  { id: 'a', x: 0, y: 0, w: 2, h: 2 },
  { id: 'b', x: 4, y: 0, w: 2, h: 2 }
]

function dragFrame(overrides: Partial<DragMoveInput> = {}): DragMoveInput {
  return {
    pointer: { x: 600, y: 300 },
    containerRect: { left: 0, top: 0 },
    dragOffset: { x: 0, y: 0 },
    draggedItemId: 'a',
    originalPosition: { x: 0, y: 0, w: 2, h: 2 },
    layout: baseLayout,
    config: baseConfig,
    ...overrides
  }
}

describe('computeDragMove', () => {
  it('snaps to the rendered last column even with wide padding', () => {
    const result = computeDragMove(dragFrame({
      config: { ...baseConfig, cols: 6, containerWidth: 336, containerPadding: [32, 16] },
      pointer: { x: 224, y: 16 },
      layout: [baseLayout[0]]
    }))
    expect(result?.placeholder.x).toBe(4)
  })

  it('returns null when the dragged item does not exist', () => {
    expect(computeDragMove(dragFrame({ draggedItemId: 'missing' }))).toBeNull()
  })

  it('returns null when the dragged item is static', () => {
    const layout: GridItem[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 2, static: true }]
    expect(computeDragMove(dragFrame({ layout }))).toBeNull()
  })

  it('produces a compacted layout and placeholder for a valid move', () => {
    const result = computeDragMove(dragFrame())
    expect(result).not.toBeNull()
    expect(result!.placeholder.w).toBe(2)
    expect(result!.placeholder.h).toBe(2)
    expect(result!.layout.find(i => i.id === 'a')).toBeDefined()
  })

  it('clamps the placeholder within maxRows', () => {
    const result = computeDragMove(dragFrame({
      pointer: { x: 100, y: 100000 },
      config: { ...baseConfig, maxRows: 3 }
    }))
    expect(result).not.toBeNull()
    expect(result!.placeholder.y + result!.placeholder.h).toBeLessThanOrEqual(3)
  })

  it('applies bounded constraints', () => {
    const result = computeDragMove(dragFrame({
      pointer: { x: 100000, y: 100000 },
      config: { ...baseConfig, isBounded: true }
    }))
    expect(result).not.toBeNull()
    expect(result!.placeholder.x).toBeLessThanOrEqual(baseConfig.cols - result!.placeholder.w)
    expect(result!.placeholder.y).toBeGreaterThanOrEqual(0)
  })

  it('returns null when preventCollision blocks an overlapping move', () => {
    const result = computeDragMove(dragFrame({
      pointer: { x: 400, y: 0 },
      draggedItemId: 'a',
      layout: [
        { id: 'a', x: 0, y: 0, w: 4, h: 2 },
        { id: 'b', x: 4, y: 0, w: 4, h: 2 }
      ],
      config: { ...baseConfig, preventCollision: true, allowOverlap: false }
    }))
    expect(result).toBeNull()
  })

  it('allows overlap without moving items when allowOverlap is true', () => {
    const result = computeDragMove(dragFrame({
      config: { ...baseConfig, allowOverlap: true }
    }))
    expect(result).not.toBeNull()
  })

  it('honours an explicit margin in the config', () => {
    const result = computeDragMove(dragFrame({
      config: { ...baseConfig, margin: [10, 10] }
    }))
    expect(result).not.toBeNull()
  })
})

it('keeps the requested overlap even with default compaction on a full row', () => {
  const result = computeDragMove(dragFrame({
    pointer: { x: 400, y: 0 },
    config: { ...baseConfig, allowOverlap: true, maxRows: 2 }
  }))
  expect(result?.layout).toEqual([{ ...baseLayout[0], x: 4 }, baseLayout[1]])
})

it('rejects compaction that would push a neighbor past maxRows', () => {
  expect(computeDragMove(dragFrame({
    pointer: { x: 400, y: 0 },
    config: { ...baseConfig, maxRows: 2 }
  }))).toBeNull()
})
