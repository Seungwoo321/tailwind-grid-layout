import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / inactive-events', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should handle drag start when isDraggable is false', () => {
    const onDragStart = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        isDraggable={false}
        onDragStart={onDragStart}
      >
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    expect(gridItem).toBeTruthy()

    act(() => {
      fireEvent.mouseDown(gridItem, {
      button: 0,
      clientX: 50,
      clientY: 50
    })
    })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should handle drag start when item.isDraggable is false', () => {
    const onDragStart = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        isDraggable={true}
        onDragStart={onDragStart}
      >
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    expect(gridItem).toBeTruthy()

    act(() => {

      fireEvent.mouseDown(gridItem, {
      button: 0,
      clientX: 50,
      clientY: 50
    })

    })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should handle mouse move without active drag state', () => {
    const onDrag = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    render(
      <GridContainer
        items={items}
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

  it('should use draggedItem as fallback when originalPosition is null', () => {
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
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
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

  it('should handle mouse up without active drag state', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    render(
      <GridContainer
        items={items}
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

  it('should handle drag stop with null placeholder', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        onDragStop={onDragStop}
      >
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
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

  it('should handle resize start when isResizable is false', () => {
    const onResizeStart = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        isResizable={false}
        onResizeStart={onResizeStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandles = container.querySelectorAll('[data-resize-handle]')
    expect(resizeHandles.length).toBe(0)
  })

  it('should handle resize start when item.isResizable is false', () => {
    const onResizeStart = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isResizable: false }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        isResizable={true}
        onResizeStart={onResizeStart}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandles = container.querySelectorAll('[data-resize-handle]')
    expect(resizeHandles.length).toBe(0)
  })

  it('should handle mouse move without active resize state', () => {
    const onResize = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    render(
      <GridContainer
        items={items}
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

  it('should handle mouse up without active resize state', () => {
    const onResizeStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    render(
      <GridContainer
        items={items}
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

  it('should handle drag stop when element is not found', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container, rerender } = render(
      <GridContainer
        items={items}
        onDragStop={onDragStop}
      >
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })

    rerender(
      <GridContainer
        items={[]}
        onDragStop={onDragStop}
      >
        {(item) => <div data-testid={`item-${item.id}`}>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onDragStop).not.toHaveBeenCalled()
  })
})
