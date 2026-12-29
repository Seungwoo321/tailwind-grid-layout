import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem, GridContainerProps as _GridContainerProps } from '../../types'

describe('GridContainer / interaction-guards', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should not call onDragStart when dragging is disabled at container or item level', () => {
    const onDragStart = vi.fn()

    const { rerender } = render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        isDraggable={false}
        onDragStart={onDragStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem1 = document.querySelector('[data-grid-id="1"]') as HTMLElement
    act(() => {
      fireEvent.mouseDown(gridItem1, { button: 0, clientX: 0, clientY: 0 })
    })
    expect(onDragStart).not.toHaveBeenCalled()

    rerender(
      <GridContainer
        items={[{ id: '2', x: 0, y: 0, w: 2, h: 2, isDraggable: false }]}
        isDraggable={true}
        onDragStart={onDragStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem2 = document.querySelector('[data-grid-id="2"]') as HTMLElement
    act(() => {
      fireEvent.mouseDown(gridItem2, { button: 0, clientX: 0, clientY: 0 })
    })
    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should not process drag move without active drag state', () => {
    const onDrag = vi.fn()

    render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        onDrag={onDrag}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    expect(onDrag).not.toHaveBeenCalled()
  })

  it('should handle drag with originalPosition fallback', () => {
    const onDrag = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        preventCollision={false}
        allowOverlap={false}
        onDrag={onDrag}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    expect(onDrag).toHaveBeenCalled()
  })

  it('should not process drag end without active drag state', () => {
    const onDragStop = vi.fn()

    render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        onDragStop={onDragStop}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onDragStop).not.toHaveBeenCalled()
  })

  it('should handle drag stop with placeholder fallback', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    const { container } = render(
      <GridContainer
        items={items}
        onDragStop={onDragStop}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onDragStop).toHaveBeenCalled()
  })

  it('should not start resize when disabled at container or item level', () => {
    const onResizeStart = vi.fn()

    const { rerender, container } = render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        isResizable={false}
        onResizeStart={onResizeStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    let resizeHandles = container.querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(resizeHandles.length).toBe(0)

    rerender(
      <GridContainer
        items={[{ id: '2', x: 0, y: 0, w: 2, h: 2, isResizable: false }]}
        isResizable={true}
        onResizeStart={onResizeStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    resizeHandles = container.querySelectorAll('[class*="cursor-"][class*="resize"]')
    expect(resizeHandles.length).toBe(0)
  })

  it('should not process resize move without active resize state', () => {
    const onResize = vi.fn()

    render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        isResizable={true}
        onResize={onResize}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    expect(onResize).not.toHaveBeenCalled()
  })

  it('should not process resize end without active resize state', () => {
    const onResizeStop = vi.fn()

    render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        isResizable={true}
        onResizeStop={onResizeStop}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onResizeStop).not.toHaveBeenCalled()
  })

  it('should handle edge cases in drag and resize operations', () => {
    const onDragStart = vi.fn()
    const onDragStop = vi.fn()
    const onResizeStart = vi.fn()
    const onResizeStop = vi.fn()

    const TestComponent = () => {
      const [items, setItems] = React.useState<GridItem[]>([
        { id: '1', x: 0, y: 0, w: 2, h: 2 }
      ])

      return (
        <GridContainer
          items={items}
          onDragStart={onDragStart}
          onDragStop={onDragStop}
          onResizeStart={onResizeStart}
          onResizeStop={onResizeStop}
        >
          {(item) => (
            <div>
              <span>{item.id}</span>
              <button onClick={() => setItems([])}>Clear</button>
            </div>
          )}
        </GridContainer>
      )
    }

    const { container } = render(<TestComponent />)

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })

    const clearButton = container.querySelector('button') as HTMLElement
    fireEvent.click(clearButton)

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onDragStart).toHaveBeenCalled()
    expect(onDragStop).not.toHaveBeenCalled()
  })
})
