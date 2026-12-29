import { tick } from 'svelte'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/svelte'
import GridHarness from './GridHarness.svelte'
import type { GridItem } from '@tailwind-grid-layout/core'

const baseItems: GridItem[] = [
  { id: 'a', x: 0, y: 0, w: 2, h: 2 },
  { id: 'b', x: 4, y: 0, w: 2, h: 2 }
]

function move(type: string, clientX: number, clientY: number) {
  document.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true }))
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('Svelte GridContainer (component)', () => {
  it('keeps committed geometry through configuration updates and accepts new item props', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1200)
    const items = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }]
    const props = { items, gap: 0, containerPadding: [0, 0], rowHeight: 60 }
    const onlayoutchange = vi.fn()
    const { container, rerender } = render(GridHarness, { props: { ...props, onlayoutchange } })
    const tile = container.querySelector<HTMLElement>('[data-grid-id="a"]')!
    await fireEvent.mouseDown(tile, { clientX: 0, clientY: 0 })
    move('mousemove', 200, 0)
    await tick()
    expect(container.querySelector<HTMLElement>('.pointer-events-none')!.style.left).toBe('200px')
    expect(container.querySelector<HTMLElement>('.pointer-events-none')!.style.zIndex).toBe('9')
    move('mouseup', 200, 0)
    await tick()
    expect(tile.style.left).toBe('200px')
    await fireEvent.mouseDown(tile.querySelector('[data-testid="resize-handle-se"]')!, { clientX: 400, clientY: 120 })
    move('mousemove', 500, 180)
    await tick()
    expect(container.querySelector<HTMLElement>('.pointer-events-none')!.style.width).toBe('300px')
    expect(container.querySelector<HTMLElement>('.pointer-events-none')!.style.zIndex).toBe('8')
    move('mouseup', 500, 180)
    await tick()
    expect(tile.style.width).toBe('300px')
    expect(tile.style.height).toBe('180px')
    expect(onlayoutchange.mock.calls).toEqual([
      [[{ id: 'a', x: 2, y: 0, w: 2, h: 2 }]],
      [[{ id: 'a', x: 2, y: 0, w: 3, h: 3 }]]
    ])
    await rerender({ cols: 6 })
    expect(tile.style.left).toBe('400px')
    expect(tile.style.width).toBe('600px')
    await rerender({ items: [{ id: 'a', x: 1, y: 0, w: 1, h: 2, static: true }] })
    expect(tile.style.left).toBe('200px')
    expect(tile.querySelector('[data-testid]')).toBeNull()
  })

  it.each(['[data-grid-id="a"]', '[data-testid="resize-handle-se"]'])(
    'detaches an active interaction on unmount from %s',
    async selector => {
      const onLayoutChange = vi.fn()
      const { container, unmount } = render(GridHarness, { props: { items: baseItems, onlayoutchange: onLayoutChange } })
      await fireEvent.mouseDown(container.querySelector(selector)!, { clientX: 0, clientY: 0 })
      expect(document.body.style.userSelect).toBe('none')
      unmount()
      move('mousemove', 200, 120)
      move('mouseup', 200, 120)
      expect(onLayoutChange).not.toHaveBeenCalled()
      expect(document.body.style.userSelect).toBe('')
      expect(document.body.classList.contains('grid-dragging')).toBe(false)
    }
  )

  it('renders items through the snippet', () => {
    const { container } = render(GridHarness, { props: { items: baseItems } })
    expect(container.querySelectorAll('[data-grid-id]')).toHaveLength(2)
    expect(container.querySelector('[data-cell="a"]')?.textContent).toContain('a')
  })

  it('runs a full drag cycle and fires callbacks', async () => {
    const ondragstart = vi.fn()
    const ondrag = vi.fn()
    const ondragstop = vi.fn()
    const onlayoutchange = vi.fn()
    const { container } = render(GridHarness, {
      props: { items: baseItems, ondragstart, ondrag, ondragstop, onlayoutchange }
    })
    const itemA = container.querySelector('[data-grid-id="a"]') as HTMLElement
    await fireEvent.mouseDown(itemA, { clientX: 0, clientY: 0 })
    move('mousemove', 200, 120)
    await Promise.resolve()
    move('mouseup', 200, 120)
    await Promise.resolve()
    expect(ondragstart).toHaveBeenCalled()
    expect(ondrag).toHaveBeenCalled()
    expect(ondragstop).toHaveBeenCalled()
    expect(onlayoutchange).toHaveBeenCalled()
  })

  it('shows the drag placeholder during a drag', async () => {
    const { container } = render(GridHarness, { props: { items: baseItems } })
    const itemA = container.querySelector('[data-grid-id="a"]') as HTMLElement
    await fireEvent.mouseDown(itemA, { clientX: 0, clientY: 0 })
    move('mousemove', 150, 90)
    await Promise.resolve()
    expect(container.innerHTML).toContain('rgba(59, 130, 246, 0.15)')
    move('mouseup', 150, 90)
    await Promise.resolve()
  })

  it('runs a resize cycle and shows the resize placeholder', async () => {
    const onresizestart = vi.fn()
    const onresize = vi.fn()
    const onresizestop = vi.fn()
    const { container } = render(GridHarness, {
      props: { items: baseItems, onresizestart, onresize, onresizestop }
    })
    const handle = container.querySelector('[data-testid="resize-handle-se"]') as HTMLElement
    await fireEvent.mouseDown(handle, { clientX: 0, clientY: 0 })
    move('mousemove', 300, 200)
    await Promise.resolve()
    expect(container.innerHTML).toContain('rgba(59, 130, 246, 0.1)')
    move('mouseup', 300, 200)
    await Promise.resolve()
    expect(onresizestart).toHaveBeenCalled()
    expect(onresize).toHaveBeenCalled()
    expect(onresizestop).toHaveBeenCalled()
  })

  it('does not start a drag on a static item', async () => {
    const ondragstart = vi.fn()
    const { container } = render(GridHarness, {
      props: { items: [{ id: 'a', x: 0, y: 0, w: 2, h: 2, static: true }], ondragstart }
    })
    const itemA = container.querySelector('[data-grid-id="a"]') as HTMLElement
    await fireEvent.mouseDown(itemA, { clientX: 0, clientY: 0 })
    move('mousemove', 200, 120)
    await Promise.resolve()
    expect(ondragstart).not.toHaveBeenCalled()
  })

  it('starts a drag from a touch event', async () => {
    const ondragstart = vi.fn()
    const { container } = render(GridHarness, { props: { items: baseItems, ondragstart } })
    const itemA = container.querySelector('[data-grid-id="a"]') as HTMLElement
    await fireEvent.touchStart(itemA, { touches: [{ clientX: 0, clientY: 0 }] })
    expect(ondragstart).toHaveBeenCalled()
  })

  it('reconciles when items change', async () => {
    const { container, rerender } = render(GridHarness, { props: { items: baseItems } })
    await rerender({ items: [...baseItems, { id: 'c', x: 0, y: 9, w: 2, h: 2 }] })
    expect(container.querySelectorAll('[data-grid-id]')).toHaveLength(3)
    await rerender({ items: [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }] })
    expect(container.querySelectorAll('[data-grid-id]')).toHaveLength(1)
  })

  it('renders edge resize handles', () => {
    const { container } = render(GridHarness, { props: { items: baseItems, resizeHandles: ['n', 'e'] } })
    expect(container.querySelector('[data-testid="resize-handle-n"]')).toBeTruthy()
    expect(container.querySelector('[data-testid="resize-handle-e"]')).toBeTruthy()
  })

  it('applies a fixed height with preserveInitialHeight + autoSize off', () => {
    const { container } = render(GridHarness, {
      props: { items: baseItems, preserveInitialHeight: true, autoSize: false }
    })
    const grid = container.querySelector('.tailwind-grid-layout') as HTMLElement
    expect(grid.getAttribute('style')).toContain('height')
  })

  it('does not drag when clicking a draggableCancel target', async () => {
    const ondragstart = vi.fn()
    const { container } = render(GridHarness, {
      props: { items: baseItems, draggableCancel: '[data-cell]', ondragstart }
    })
    const cell = container.querySelector('[data-cell="a"]') as HTMLElement
    await fireEvent.mouseDown(cell, { clientX: 0, clientY: 0 })
    expect(ondragstart).not.toHaveBeenCalled()
  })

  it('prevents default on double-click of items and handles', async () => {
    const { container } = render(GridHarness, { props: { items: baseItems } })
    const itemA = container.querySelector('[data-grid-id="a"]') as HTMLElement
    const handle = container.querySelector('[data-testid="resize-handle-se"]') as HTMLElement
    const itemDefaultAllowed = await fireEvent.dblClick(itemA)
    const handlePrevented = await fireEvent.dblClick(handle)
    expect(itemDefaultAllowed).toBe(false)
    expect(handlePrevented).toBe(false)
  })

  it('observes the container with ResizeObserver when available', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe
        unobserve() {}
        disconnect = disconnect
      }
    )
    const { unmount } = render(GridHarness, { props: { items: baseItems } })
    expect(observe).toHaveBeenCalled()
    unmount()
    expect(disconnect).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
