import { describe, it, expect } from 'vitest'
import type { GridItem, DragState, ResizeState } from '../types'
import {
  mergeItems,
  computeItemBox,
  pixelBoxFor,
  computeInitialHeight,
  computeContainerHeightStyle,
  styleToString,
  shouldStartDrag,
  isVisibleHandle,
  itemClass,
  resizeHandleView,
  type GridViewConfig
} from '../view'
import { initialDragState } from '../interaction/drag-controller'
import { initialResizeState } from '../interaction/resize-controller'

const config: GridViewConfig = {
  cols: 12,
  rowHeight: 60,
  gap: 16,
  containerPadding: [0, 0],
  containerWidth: 1200
}

const items: GridItem[] = [
  { id: 'a', x: 0, y: 0, w: 2, h: 2 },
  { id: 'b', x: 4, y: 0, w: 2, h: 2 }
]

describe('mergeItems', () => {
  it('keeps positions when items are added', () => {
    const merged = mergeItems(items, [...items, { id: 'c', x: 0, y: 9, w: 2, h: 2 }], 12, 'vertical')
    expect(merged).toHaveLength(3)
  })
  it('drops removed items', () => {
    expect(mergeItems(items, [items[0]], 12, 'vertical')).toHaveLength(1)
  })
  it('adopts incoming positions when ids are unchanged', () => {
    const merged = mergeItems(items, [{ id: 'a', x: 5, y: 5, w: 2, h: 2 }, { id: 'b', x: 4, y: 0, w: 2, h: 2 }], 12, 'vertical')
    expect(merged.find(i => i.id === 'a')?.x).toBe(5)
  })
})

describe('computeItemBox', () => {
  it('returns the static box when idle', () => {
    expect(computeItemBox(items[0], false, false, initialDragState, initialResizeState, config, null).width).toBeGreaterThan(0)
  })
  it('follows the cursor while dragging', () => {
    const dragState: DragState = { ...initialDragState, isDragging: true, draggedItem: 'a', dragOffset: { x: 5, y: 5 }, currentMousePos: { x: 300, y: 200 } }
    const box = computeItemBox(items[0], true, false, dragState, initialResizeState, config, { left: 0, top: 0 })
    expect(box.left).toBe(295)
    expect(box.top).toBe(195)
  })
  it('uses pixel size/pos while resizing', () => {
    const resizeState: ResizeState = { ...initialResizeState, isResizing: true, resizedItem: 'a', currentPixelSize: { w: 111, h: 222 }, currentPixelPos: { x: 33, y: 44 } }
    expect(computeItemBox(items[0], false, true, initialDragState, resizeState, config, null)).toEqual({ left: 33, top: 44, width: 111, height: 222 })
  })
})

describe('pixelBoxFor', () => {
  it('computes a box for a bare grid position', () => {
    expect(pixelBoxFor({ x: 0, y: 0, w: 2, h: 2 }, config).width).toBeGreaterThan(0)
  })
})

describe('computeInitialHeight', () => {
  it('returns the max content height', () => {
    expect(computeInitialHeight(items, 60, 16)).toBe(2 * 76)
  })
  it('honours margin', () => {
    expect(computeInitialHeight(items, 60, 16, [10, 20])).toBe(2 * 80)
  })
  it('returns 0 for empty', () => {
    expect(computeInitialHeight([], 60, 16)).toBe(0)
  })
})

describe('computeContainerHeightStyle', () => {
  const opts = (o: Partial<{ autoSize: boolean; preserveInitialHeight: boolean; initialHeight: number | null }>) =>
    ({ autoSize: true, preserveInitialHeight: false, initialHeight: null, ...o })
  it('fixed height with preserve + autoSize off', () => {
    expect(computeContainerHeightStyle(items, config, opts({ autoSize: false, preserveInitialHeight: true, initialHeight: 100 }))).toHaveProperty('height')
  })
  it('max of both', () => {
    expect(computeContainerHeightStyle(items, config, opts({ autoSize: true, preserveInitialHeight: true, initialHeight: 100 }))).toHaveProperty('min-height')
  })
  it('autoSize only', () => {
    expect(computeContainerHeightStyle(items, config, opts({ autoSize: true }))).toHaveProperty('min-height')
  })
  it('empty when nothing applies', () => {
    expect(computeContainerHeightStyle(items, config, opts({ autoSize: false }))).toEqual({})
  })
  it('margin on empty grid', () => {
    expect(computeContainerHeightStyle([], { ...config, margin: [10, 20] }, opts({ autoSize: true }))).toHaveProperty('min-height')
  })
})

describe('styleToString', () => {
  it('converts CSS property names while preserving URL values', () => {
    expect(styleToString({ backgroundImage: 'url(data:image/svg+xml,MyLogo)' }))
      .toBe('background-image:url(data:image/svg+xml,MyLogo)')
  })

  it('numbers as px, strings verbatim', () => {
    expect(styleToString({ left: 10, color: 'red' })).toBe('left:10px;color:red')
  })
})

describe('shouldStartDrag', () => {
  const el = (html: string): HTMLElement => {
    const root = document.createElement('div')
    root.innerHTML = html
    return root.firstElementChild as HTMLElement
  }
  const item: GridItem = { id: 'a', x: 0, y: 0, w: 2, h: 2 }
  it('false for static', () => expect(shouldStartDrag(el('<div></div>'), { ...item, static: true }, true)).toBe(false))
  it('false for resize handle class', () => expect(shouldStartDrag(el('<div class="react-grid-layout__resize-handle"></div>'), item, true)).toBe(false))
  it('false for resize handle testid', () => expect(shouldStartDrag(el('<div data-testid="resize-handle-e"></div>'), item, true)).toBe(false))
  it('false when not draggable', () => expect(shouldStartDrag(el('<div></div>'), item, false)).toBe(false))
  it('false for action button', () => expect(shouldStartDrag(el('<button></button>'), item, true)).toBe(false))
  it('false when matching cancel', () => expect(shouldStartDrag(el('<div class="no-drag"></div>'), item, true, '.no-drag')).toBe(false))
  it('true for plain target', () => expect(shouldStartDrag(el('<div></div>'), item, true)).toBe(true))
  it('true with a drag handle', () => expect(shouldStartDrag(el('<div class="grid-drag-handle"></div>'), item, true)).toBe(true))
})

describe('isVisibleHandle', () => {
  it('corner true, edge false', () => {
    expect(isVisibleHandle('se')).toBe(true)
    expect(isVisibleHandle('n')).toBe(false)
  })
})

describe('itemClass', () => {
  const item: GridItem = { id: 'a', x: 0, y: 0, w: 2, h: 2 }
  it('grabbing when dragging', () => expect(itemClass(item, { isDragging: true, isResizing: false, isColliding: false, isDraggable: true })).toContain('cursor-grabbing'))
  it('resizing + colliding', () => {
    const c = itemClass(item, { isDragging: false, isResizing: true, isColliding: true, isDraggable: true })
    expect(c).toContain('z-40')
    expect(c).toContain('ring-1')
  })
  it('static → not-allowed', () => expect(itemClass({ ...item, static: true }, { isDragging: false, isResizing: false, isColliding: false, isDraggable: true })).toContain('cursor-not-allowed'))
  it('not draggable → default', () => expect(itemClass(item, { isDragging: false, isResizing: false, isColliding: false, isDraggable: false })).toContain('cursor-default'))
})

describe('resizeHandleView', () => {
  it('active visible corner', () => {
    const v = resizeHandleView('se', true, true)
    expect(v.kind).toBe('corner')
    expect(v.class).toContain('react-grid-layout__resize-handle')
  })
  it('inactive corner', () => expect(resizeHandleView('nw', false, true).class).toContain('cursor-not-allowed'))
  it('invisible corner → none', () => expect(resizeHandleView('se', true, false).kind).toBe('none'))
  it('active edge', () => expect(resizeHandleView('e', true, true).kind).toBe('edge'))
  it('inactive edge', () => expect(resizeHandleView('s', false, true).class).toContain('pointer-events-none'))
  it('unknown → none', () => expect(resizeHandleView('x' as never, true, true).kind).toBe('none'))
})

it('preserves overlapping coordinates when another tile joins the grid', () => {
  const stacked = items.map(tile => ({...tile, x: 0}))
  expect(mergeItems([stacked[0]], stacked, 12, 'vertical', true)).toEqual(stacked)
})
