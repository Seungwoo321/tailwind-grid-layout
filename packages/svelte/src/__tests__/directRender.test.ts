import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/svelte'
import ResizeHandle from '../components/ResizeHandle.svelte'
import GridItem from '../components/GridItem.svelte'
import GridContainer from '../components/GridContainer.svelte'
import type { GridItem as GridItemType } from '@tailwind-grid-layout/core'

const item: GridItemType = { id: 'a', x: 0, y: 0, w: 2, h: 2 }

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

describe('component branch coverage', () => {
  it('ignores events on an inactive corner handle', async () => {
    const onresizestart = vi.fn()
    const { container } = render(ResizeHandle, { props: { position: 'se', isActive: false, onresizestart } })
    const el = container.querySelector('[data-testid="resize-handle-se"]') as HTMLElement
    await fireEvent.mouseDown(el)
    expect(onresizestart).not.toHaveBeenCalled()
  })

  it('ignores events on an inactive edge handle', async () => {
    const onresizestart = vi.fn()
    const { container } = render(ResizeHandle, { props: { position: 'e', isActive: false, onresizestart } })
    const el = container.querySelector('[data-testid="resize-handle-e"]') as HTMLElement
    await fireEvent.mouseDown(el)
    expect(onresizestart).not.toHaveBeenCalled()
  })

  it('blocks standalone interactions on static and disabled items', async () => {
    const ondragstart = vi.fn()
    const { container, rerender } = render(GridItem, {
      props: { item: { ...item, static: true }, box: { left: 0, top: 0, width: 100, height: 100 }, ondragstart }
    })
    const tile = container.querySelector('[data-grid-id="a"]')!
    await fireEvent.mouseDown(tile)
    expect(tile.querySelector('[data-testid]')).toBeNull()
    await rerender({ item: { ...item, isDraggable: false, isResizable: false } })
    await fireEvent.mouseDown(tile)
    expect(tile.querySelector('[data-testid]')).toBeNull()
    expect(ondragstart).not.toHaveBeenCalled()
  })

  it('renders a grid item without a children snippet', () => {
    const { container } = render(GridItem, {
      props: { item, box: { left: 0, top: 0, width: 100, height: 100 } }
    })
    expect(container.querySelector('[data-grid-id="a"]')).toBeTruthy()
  })

  it('renders a grid container without a children snippet', () => {
    const { container } = render(GridContainer, { props: { items: [item] } })
    expect(container.querySelectorAll('[data-grid-id]')).toHaveLength(1)
  })

  it('fires mouse and touch handlers on active corner and edge handles', async () => {
    const onresizestart = vi.fn()
    const corner = render(ResizeHandle, { props: { position: 'se', onresizestart } })
    const cornerEl = corner.container.querySelector('[data-testid="resize-handle-se"]') as HTMLElement
    expect(cornerEl.style.backgroundImage).toContain('data:image/svg+xml')
    await fireEvent.mouseDown(cornerEl)
    await fireEvent.touchStart(cornerEl)
    cleanup()

    const edge = render(ResizeHandle, { props: { position: 'e', onresizestart } })
    const edgeEl = edge.container.querySelector('[data-testid="resize-handle-e"]') as HTMLElement
    await fireEvent.mouseDown(edgeEl)
    await fireEvent.touchStart(edgeEl)

    expect(onresizestart).toHaveBeenCalledTimes(4)
  })
})
