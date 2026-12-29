import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer gesture delivery', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
      writable: true,
      value: vi.fn(() => ({
        width: 800,
        height: 600,
        top: 0,
        left: 0,
        bottom: 600,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => {}
      }))
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('ignores a disabled tile even after enabling the grid', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false }
    ]

    const onDragStart = vi.fn()
    const { rerender, container } = render(
      <GridContainer items={items} onDragStart={onDragStart} isDraggable={false}>
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('.absolute') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })

    rerender(
      <GridContainer items={items} onDragStart={onDragStart} isDraggable={true}>
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    const gridItem2 = container.querySelector('.absolute') as HTMLElement
    act(() => {
      fireEvent.mouseDown(gridItem2, { button: 0, clientX: 0, clientY: 0 })
    })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('ignores movement without a drag', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]
    const onDrag = vi.fn()
    render(
      <GridContainer items={items} onDrag={onDrag}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    expect(onDrag).not.toHaveBeenCalled()
  })

  it('ignores release without a resize', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]
    const onResizeStop = vi.fn()
    render(
      <GridContainer items={items} onResizeStop={onResizeStop} isResizable={true}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onResizeStop).not.toHaveBeenCalled()
  })

  it('omits handles for disabled grids and tiles', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isResizable: false }
    ]

    const { rerender, container } = render(
      <GridContainer items={items} isResizable={false}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandles1 = container.querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(resizeHandles1.length).toBe(0)

    rerender(
      <GridContainer items={items} isResizable={true}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandles2 = container.querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(resizeHandles2.length).toBe(0)
  })

  it('uses row margin during resize', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={items} onResize={onResize}
        margin={[10, 20]}
        gap={30}
        isResizable={true}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('[class*="cursor-"][class*="resize"]') as HTMLElement

    expect(resizeHandle).toBeInTheDocument()

      act(() => {

        fireEvent.mouseDown(resizeHandle, { button: 0, clientX: 100, clientY: 100 })

      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })
      })
      act(() => {
        fireEvent.mouseUp(document)
      })

    expect(onResize.mock.lastCall?.[2]).toMatchObject({ id: '1', h: 3 })
  })

  it('shows a handle only for the resizable tile', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isResizable: false },
      { id: '2', x: 2, y: 0, w: 2, h: 2, isResizable: true }
    ]

    const { container } = render(
      <GridContainer items={items} isResizable={true}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItems = container.querySelectorAll('.absolute')
    const item1Handles = gridItems[0].querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(item1Handles.length).toBe(0)

    const item2Handles = gridItems[1].querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(item2Handles.length).toBeGreaterThan(0)
  })

  it('gives an empty grid finite dimensions', () => {
    const { container } = render(
      <GridContainer items={[]} autoSize={true}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridContainer = container.querySelector('.relative') as HTMLElement
    expect(gridContainer).toBeInTheDocument()

    expect(gridContainer.style.cssText).not.toMatch(/Infinity|NaN/)
  })

  it('reports starting geometry on immediate release', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { getByText } = render(
      <GridContainer items={items} onDragStop={onDragStop}>{item => item.id}</GridContainer>
    )
    fireEvent.mouseDown(getByText('1'), { button: 0, clientX: 0, clientY: 0 })
    fireEvent.mouseUp(document)
    expect(onDragStop.mock.lastCall?.[1]).toEqual(items[0])
  })

  it('should use placeholder fallback in onDragStop', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer items={items} onDragStop={onDragStop}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('.absolute') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 1, clientY: 1 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onDragStop.mock.lastCall?.[3]).toMatchObject({ id: '1', x: 0, y: 0 })
  })
})
