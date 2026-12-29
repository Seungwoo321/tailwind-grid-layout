import { tileElement } from '../tile-element'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  DragController,
  type DragControllerHost,
  type DragControllerCallbacks
} from '../drag-controller'
import type { GridItem, DragState } from '../../types'
import type { DragMoveConfig } from '../drag'

const config: DragMoveConfig = {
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

function mouse(type: string, clientX: number, clientY: number) {
  return new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true })
}

function syntheticTouch(type: string, touches: Array<{ clientX: number; clientY: number }>) {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(e, 'touches', { value: touches, configurable: true })
  Object.defineProperty(e, 'changedTouches', { value: touches, configurable: true })
  return e as unknown as TouchEvent
}

interface HostHarness {
  host: DragControllerHost
  container: HTMLElement
  itemEl: HTMLElement
  setLayoutCalls: GridItem[][]
  commitCalls: GridItem[][]
  stateChanges: DragState[]
  setLayout(l: GridItem[]): void
}

function makeHost(opts: {
  layout?: GridItem[]
  config?: DragMoveConfig
  callbacks?: DragControllerCallbacks
  containerRect?: { left: number; top: number } | null
  withItemEl?: boolean
} = {}): HostHarness {
  let layout = opts.layout ?? [
    { id: 'a', x: 0, y: 0, w: 2, h: 2 },
    { id: 'b', x: 4, y: 0, w: 2, h: 2 }
  ]
  const container = document.createElement('div')
  const itemEl = document.createElement('div')
  itemEl.setAttribute('data-grid-id', 'a')
  if (opts.withItemEl !== false) container.appendChild(itemEl)
  document.body.appendChild(container)

  const setLayoutCalls: GridItem[][] = []
  const commitCalls: GridItem[][] = []
  const stateChanges: DragState[] = []

  const host: DragControllerHost = {
    getLayout: () => layout,
    getConfig: () => opts.config ?? config,
    getContainerRect: () =>
      opts.containerRect !== undefined ? opts.containerRect : { left: 0, top: 0 },
    getContainerElement: () => container,
    setLayout: (l) => {
      layout = l
      setLayoutCalls.push(l)
    },
    commitLayout: (l) => commitCalls.push(l),
    getCallbacks: () => opts.callbacks ?? {},
    onStateChange: (s) => stateChanges.push(s)
  }

  return {
    host,
    container,
    itemEl,
    setLayoutCalls,
    commitCalls,
    stateChanges,
    setLayout: (l) => { layout = l }
  }
}

describe('DragController', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    document.body.classList.remove('grid-dragging')
  })

  it('keeps the last valid position when dragging onto a static tile without compaction', () => {
    const layout = [
      { id: 'a', x: 0, y: 0, w: 1, h: 1 },
      { id: 'b', x: 2, y: 0, w: 1, h: 1, static: true }
    ]
    const h = makeHost({ layout, config: { ...config, compactType: null, allowOverlap: false } })
    const controller = new DragController(h.host)
    controller.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 100, 0))
    document.dispatchEvent(mouse('mousemove', 200, 0))
    document.dispatchEvent(mouse('mouseup', 200, 0))
    expect(h.commitCalls).toEqual([[{ ...layout[0], x: 1 }, layout[1]]])
  })

  it('ignores start when the item does not exist', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    c.start('missing', mouse('mousedown', 0, 0), h.itemEl)
    expect(h.stateChanges).toHaveLength(0)
    expect(c.getState().isDragging).toBe(false)
  })

  it('ignores start when the pointer position is unresolvable', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    c.start('a', syntheticTouch('touchstart', []), h.itemEl)
    expect(h.stateChanges).toHaveLength(0)
  })

  it('starts a drag, fires onDragStart, and sets grabbing styles', () => {
    const starts: unknown[] = []
    const h = makeHost({ callbacks: { onDragStart: (...a) => starts.push(a) } })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    expect(c.getState().isDragging).toBe(true)
    expect(c.getState().draggedItem).toBe('a')
    expect(starts).toHaveLength(1)
    expect(document.body.style.cursor).toBe('grabbing')
    expect(document.body.classList.contains('grid-dragging')).toBe(true)
    c.destroy()
  })

  it('does not call preventDefault on a touch start (item adapter owns it)', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    const ev = syntheticTouch('touchstart', [{ clientX: 0, clientY: 0 }])
    let prevented = false
    ev.preventDefault = () => { prevented = true }
    c.start('a', ev, h.itemEl)
    expect(prevented).toBe(false)
    c.destroy()
  })

  it('updates layout and fires onDrag during a mouse move', () => {
    const drags: unknown[] = []
    const h = makeHost({ callbacks: { onDrag: (...a) => drags.push(a) } })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 200, 120))
    expect(h.setLayoutCalls.length).toBeGreaterThan(0)
    expect(drags.length).toBeGreaterThan(0)
    c.destroy()
  })

  it('ignores a move when the container is gone', () => {
    const h = makeHost({ containerRect: null })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 200, 120))
    expect(h.setLayoutCalls).toHaveLength(0)
    c.destroy()
  })

  it('ignores a move when the pointer position is unresolvable', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(syntheticTouch('touchmove', []))
    expect(h.setLayoutCalls).toHaveLength(0)
    c.destroy()
  })

  it('ignores a move blocked by preventCollision', () => {
    const h = makeHost({
      layout: [
        { id: 'a', x: 0, y: 0, w: 4, h: 2 },
        { id: 'b', x: 4, y: 0, w: 4, h: 2 }
      ],
      config: { ...config, preventCollision: true }
    })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 400, 0))
    expect(h.setLayoutCalls).toHaveLength(0)
    c.destroy()
  })

  it('skips onDrag when the item element cannot be found', () => {
    const drags: unknown[] = []
    const h = makeHost({ withItemEl: false, callbacks: { onDrag: (...a) => drags.push(a) } })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 200, 120))
    expect(h.setLayoutCalls.length).toBeGreaterThan(0)
    expect(drags).toHaveLength(0)
    c.destroy()
  })

  it('calls preventDefault on a touch move', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    const ev = syntheticTouch('touchmove', [{ clientX: 200, clientY: 120 }])
    let prevented = false
    ev.preventDefault = () => { prevented = true }
    document.dispatchEvent(ev as unknown as Event)
    expect(prevented).toBe(true)
    c.destroy()
  })

  it('commits the layout and fires onDragStop on mouse up', () => {
    const stops: unknown[] = []
    const h = makeHost({ callbacks: { onDragStop: (...a) => stops.push(a) } })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 200, 120))
    document.dispatchEvent(mouse('mouseup', 200, 120))
    expect(h.commitCalls).toHaveLength(1)
    expect(stops).toHaveLength(1)
    expect(c.getState().isDragging).toBe(false)
    expect(document.body.style.cursor).toBe('')
  })

  it('still commits when onDragStop is absent or item element is missing', () => {
    const h = makeHost({ withItemEl: false })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mouseup', 0, 0))
    expect(h.commitCalls).toHaveLength(1)
  })

  it('skips onDragStop when the dragged item no longer exists', () => {
    const stops: unknown[] = []
    const h = makeHost({ callbacks: { onDragStop: (...a) => stops.push(a) } })
    const c = new DragController(h.host)
    c.start('a', mouse('mousedown', 0, 0), h.itemEl)
    h.setLayout([{ id: 'b', x: 4, y: 0, w: 2, h: 2 }])
    document.dispatchEvent(mouse('mouseup', 0, 0))
    expect(stops).toHaveLength(0)
    expect(h.commitCalls).toHaveLength(1)
  })

  it('destroy clears listeners without an active drag', () => {
    const h = makeHost()
    const c = new DragController(h.host)
    expect(() => c.destroy()).not.toThrow()
  })
})

it('matches literal tile IDs without interpreting selector characters', () => {
  const container = document.createElement('div')
  const tile = document.createElement('div')
  tile.dataset.gridId = 'sales"]'
  container.append(tile)
  expect(tileElement(container, tile.dataset.gridId)).toBe(tile)
  expect(tileElement(null, tile.dataset.gridId)).toBeUndefined()
})
