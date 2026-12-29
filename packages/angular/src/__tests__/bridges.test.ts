import { describe, it, expect, vi, afterEach } from 'vitest'
import { createDragBridge } from '../lib/createDragBridge'
import { createResizeBridge } from '../lib/createResizeBridge'
import type { GridItem } from '@tailwind-grid-layout/core'

const layout: GridItem[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }]

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createDragBridge', () => {
  it('exposes an idle initial drag state', () => {
    const b = createDragBridge({
      getLayout: () => layout,
      getConfig: () => ({
        cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200,
        preventCollision: false, allowOverlap: false, isBounded: false, compactType: 'vertical'
      }),
      getContainer: () => null,
      setLayout: () => {},
      commitLayout: () => {},
      getCallbacks: () => ({})
    })
    expect(b.dragState().isDragging).toBe(false)
    b.destroy()
  })

  it('drives a full drag cycle through the controller', () => {
    const setLayout = vi.fn()
    const commit = vi.fn()
    const container = document.createElement('div')
    const el = document.createElement('div')
    el.setAttribute('data-grid-id', 'a')
    container.appendChild(el)
    document.body.appendChild(container)

    const b = createDragBridge({
      getLayout: () => layout,
      getConfig: () => ({
        cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200,
        preventCollision: false, allowOverlap: false, isBounded: false, compactType: 'vertical'
      }),
      getContainer: () => container,
      setLayout,
      commitLayout: commit,
      getCallbacks: () => ({})
    })
    b.handleDragStart('a', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), el)
    expect(b.dragState().isDragging).toBe(true)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 120 }))
    expect(setLayout).toHaveBeenCalled()
    document.dispatchEvent(new MouseEvent('mouseup', { clientX: 200, clientY: 120 }))
    expect(commit).toHaveBeenCalled()
    expect(b.dragState().isDragging).toBe(false)
    b.destroy()
  })

  it('ignores moves when the container is null', () => {
    const setLayout = vi.fn()
    const b = createDragBridge({
      getLayout: () => layout,
      getConfig: () => ({
        cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200,
        preventCollision: false, allowOverlap: false, isBounded: false, compactType: 'vertical'
      }),
      getContainer: () => null,
      setLayout,
      commitLayout: () => {},
      getCallbacks: () => ({})
    })
    b.handleDragStart('a', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), document.createElement('div'))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    expect(setLayout).not.toHaveBeenCalled()
    b.destroy()
  })
})

describe('createResizeBridge', () => {
  it('exposes an idle initial resize state', () => {
    const b = createResizeBridge({
      getLayout: () => layout,
      getConfig: () => ({ cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200 }),
      getContainer: () => null,
      setLayout: () => {},
      commitLayout: () => {},
      getCallbacks: () => ({})
    })
    expect(b.resizeState().isResizing).toBe(false)
    b.destroy()
  })

  it('drives a full resize cycle through the controller', () => {
    const setLayout = vi.fn()
    const commit = vi.fn()
    const container = document.createElement('div')
    const el = document.createElement('div')
    el.setAttribute('data-grid-id', 'a')
    container.appendChild(el)
    document.body.appendChild(container)

    const b = createResizeBridge({
      getLayout: () => layout,
      getConfig: () => ({ cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200 }),
      getContainer: () => container,
      setLayout,
      commitLayout: commit,
      getCallbacks: () => ({})
    })
    b.handleResizeStart('a', 'se', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), el)
    expect(b.resizeState().isResizing).toBe(true)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: 200 }))
    expect(setLayout).toHaveBeenCalled()
    document.dispatchEvent(new MouseEvent('mouseup', { clientX: 300, clientY: 200 }))
    expect(commit).toHaveBeenCalled()
    expect(b.resizeState().isResizing).toBe(false)
    b.destroy()
  })
})
