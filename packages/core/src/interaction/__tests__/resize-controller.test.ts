import { describe, it, expect, afterEach } from 'vitest'
import {
  ResizeController,
  type ResizeControllerHost,
  type ResizeControllerCallbacks
} from '../resize-controller'
import type { GridItem, ResizeState } from '../../types'
import type { ResizeMoveConfig } from '../resize'

const config: ResizeMoveConfig = {
  cols: 12,
  rowHeight: 60,
  gap: 16,
  containerPadding: [0, 0],
  containerWidth: 1200
}

function mouse(type: string, clientX: number, clientY: number) {
  return new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true })
}

function touch(type: string, touches: Array<{ clientX: number; clientY: number }>) {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(e, 'touches', { value: touches, configurable: true })
  Object.defineProperty(e, 'changedTouches', { value: touches, configurable: true })
  return e as unknown as TouchEvent
}

function makeHost(opts: {
  layout?: GridItem[]
  callbacks?: ResizeControllerCallbacks
  withItemEl?: boolean
} = {}) {
  let layout = opts.layout ?? [{ id: 'a', x: 2, y: 2, w: 3, h: 3 }]
  const container = document.createElement('div')
  const itemEl = document.createElement('div')
  itemEl.setAttribute('data-grid-id', 'a')
  if (opts.withItemEl !== false) container.appendChild(itemEl)
  document.body.appendChild(container)

  const setLayoutCalls: GridItem[][] = []
  const commitCalls: GridItem[][] = []
  const stateChanges: ResizeState[] = []

  const host: ResizeControllerHost = {
    getLayout: () => layout,
    getConfig: () => config,
    getContainerElement: () => container,
    setLayout: (l) => { layout = l; setLayoutCalls.push(l) },
    commitLayout: (l) => commitCalls.push(l),
    getCallbacks: () => opts.callbacks ?? {},
    onStateChange: (s) => stateChanges.push(s)
  }

  return { host, itemEl, setLayoutCalls, commitCalls, stateChanges, setLayout: (l: GridItem[]) => { layout = l } }
}

describe('ResizeController', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.userSelect = ''
  })

  it.each([
    { allowOverlap: false, height: 1 },
    { allowOverlap: true, height: 2 }
  ])('limits the committed resize by occupied cells and maxRows with allowOverlap=$allowOverlap', ({ allowOverlap, height }) => {
    const layout = [
      { id: 'a', x: 0, y: 0, w: 1, h: 1 },
      { id: 'b', x: 0, y: 1, w: 1, h: 1 }
    ]
    const h = makeHost({ layout })
    h.host.getConfig = () => ({ ...config, maxRows: 2, preventCollision: true, allowOverlap })
    const controller = new ResizeController(h.host)
    controller.start('a', 's', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 0, 152))
    document.dispatchEvent(mouse('mouseup', 0, 152))
    expect(h.commitCalls).toEqual([[{ ...layout[0], h: height }, layout[1]]])
  })

  it('keeps the minimum height when moving the north edge would exceed maxRows', () => {
    const layout = [{ id: 'a', x: 0, y: 0, w: 1, h: 2, minH: 2 }]
    const h = makeHost({ layout })
    h.host.getConfig = () => ({ ...config, maxRows: 2 })
    const controller = new ResizeController(h.host)
    controller.start('a', 'n', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 0, 76))
    document.dispatchEvent(mouse('mouseup', 0, 76))
    expect(h.commitCalls).toEqual([layout])
  })

  it('ignores start when the item does not exist', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    c.start('missing', 'se', mouse('mousedown', 0, 0), h.itemEl)
    expect(h.stateChanges).toHaveLength(0)
  })

  it('ignores start when the pointer position is unresolvable', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    c.start('a', 'se', touch('touchstart', []), h.itemEl)
    expect(h.stateChanges).toHaveLength(0)
  })

  it('starts a resize, fires onResizeStart, and sets userSelect', () => {
    const starts: unknown[] = []
    const h = makeHost({ callbacks: { onResizeStart: (...a) => starts.push(a) } })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    expect(c.getState().isResizing).toBe(true)
    expect(c.getState().resizedItem).toBe('a')
    expect(starts).toHaveLength(1)
    expect(document.body.style.userSelect).toBe('none')
    c.destroy()
  })

  it('does not cancel a touch twice after the adapter reserves it', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    const ev = touch('touchstart', [{ clientX: 0, clientY: 0 }])
    ev.preventDefault()
    ev.preventDefault = () => { throw new Error('already handled') }
    c.start('a', 'se', ev, h.itemEl)
    expect(c.getState().resizedItem).toBe('a')
    c.destroy()
  })

  it('prevents default on a touch start', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    const ev = touch('touchstart', [{ clientX: 0, clientY: 0 }])
    let prevented = false
    ev.preventDefault = () => { prevented = true }
    c.start('a', 'se', ev, h.itemEl)
    expect(prevented).toBe(true)
    c.destroy()
  })

  it('updates layout and fires onResize during a mouse move', () => {
    const resizes: unknown[] = []
    const h = makeHost({ callbacks: { onResize: (...a) => resizes.push(a) } })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 300, 200))
    expect(h.setLayoutCalls.length).toBeGreaterThan(0)
    expect(resizes.length).toBeGreaterThan(0)
    c.destroy()
  })

  it('ignores a move when the pointer position is unresolvable', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(touch('touchmove', []))
    expect(h.setLayoutCalls).toHaveLength(0)
    c.destroy()
  })

  it('ignores a move when the resized item no longer exists', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    h.setLayout([{ id: 'z', x: 0, y: 0, w: 1, h: 1 }])
    document.dispatchEvent(mouse('mousemove', 300, 200))
    expect(h.setLayoutCalls).toHaveLength(0)
    c.destroy()
  })

  it('skips onResize when the item element cannot be found', () => {
    const resizes: unknown[] = []
    const h = makeHost({ withItemEl: false, callbacks: { onResize: (...a) => resizes.push(a) } })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 300, 200))
    expect(h.setLayoutCalls.length).toBeGreaterThan(0)
    expect(resizes).toHaveLength(0)
    c.destroy()
  })

  it('calls preventDefault on a touch move', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    const ev = touch('touchmove', [{ clientX: 300, clientY: 200 }])
    let prevented = false
    ev.preventDefault = () => { prevented = true }
    document.dispatchEvent(ev as unknown as Event)
    expect(prevented).toBe(true)
    c.destroy()
  })

  it('commits the layout and fires onResizeStop on mouse up', () => {
    const stops: unknown[] = []
    const h = makeHost({ callbacks: { onResizeStop: (...a) => stops.push(a) } })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mousemove', 300, 200))
    document.dispatchEvent(mouse('mouseup', 300, 200))
    expect(h.commitCalls).toHaveLength(1)
    expect(stops).toHaveLength(1)
    expect(c.getState().isResizing).toBe(false)
    expect(document.body.style.userSelect).toBe('')
  })

  it('still commits when onResizeStop is absent or item element is missing', () => {
    const h = makeHost({ withItemEl: false })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    document.dispatchEvent(mouse('mouseup', 0, 0))
    expect(h.commitCalls).toHaveLength(1)
  })

  it('skips onResizeStop when the resized item no longer exists', () => {
    const stops: unknown[] = []
    const h = makeHost({ callbacks: { onResizeStop: (...a) => stops.push(a) } })
    const c = new ResizeController(h.host)
    c.start('a', 'se', mouse('mousedown', 0, 0), h.itemEl)
    h.setLayout([{ id: 'z', x: 0, y: 0, w: 1, h: 1 }])
    document.dispatchEvent(mouse('mouseup', 0, 0))
    expect(stops).toHaveLength(0)
    expect(h.commitCalls).toHaveLength(1)
  })

  it('destroy clears listeners without an active resize', () => {
    const h = makeHost()
    const c = new ResizeController(h.host)
    expect(() => c.destroy()).not.toThrow()
  })
})
