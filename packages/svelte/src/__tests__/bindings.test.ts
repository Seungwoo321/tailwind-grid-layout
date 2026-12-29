import { describe, it, expect, vi, afterEach } from 'vitest'
import { get } from 'svelte/store'
import { createDragBinding } from '../bindings/createDragBinding'
import { createResizeBinding } from '../bindings/createResizeBinding'
import type { GridItem } from '@tailwind-grid-layout/core'

const layout: GridItem[] = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }]

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createDragBinding', () => {
  it('exposes an initial idle drag state', () => {
    const b = createDragBinding({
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
    expect(get(b.dragState).isDragging).toBe(false)
    b.destroy()
  })

  it('ignores moves when the container is null', () => {
    const setLayout = vi.fn()
    const b = createDragBinding({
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
    const el = document.createElement('div')
    b.handleDragStart('a', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), el)
    expect(get(b.dragState).isDragging).toBe(true)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    expect(setLayout).not.toHaveBeenCalled()
    b.destroy()
  })
})

describe('createResizeBinding', () => {
  it('exposes an initial idle resize state and starts on demand', () => {
    const setLayout = vi.fn()
    const container = document.createElement('div')
    const el = document.createElement('div')
    el.setAttribute('data-grid-id', 'a')
    container.appendChild(el)
    document.body.appendChild(container)

    const b = createResizeBinding({
      getLayout: () => layout,
      getConfig: () => ({ cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200 }),
      getContainer: () => container,
      setLayout,
      commitLayout: () => {},
      getCallbacks: () => ({})
    })
    expect(get(b.resizeState).isResizing).toBe(false)
    b.handleResizeStart('a', 'se', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), el)
    expect(get(b.resizeState).isResizing).toBe(true)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300, clientY: 200 }))
    expect(setLayout).toHaveBeenCalled()
    document.dispatchEvent(new MouseEvent('mouseup', { clientX: 300, clientY: 200 }))
    expect(get(b.resizeState).isResizing).toBe(false)
    b.destroy()
  })
})
