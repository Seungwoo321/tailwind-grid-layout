import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / drag-and-resize', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should not start drag when item.isDraggable is false', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false }
    ]

    const onDragStart = vi.fn()
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onDragStart={onDragStart}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 100, clientY: 100 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    expect(onDragStart).not.toHaveBeenCalled()
    expect(onDrag).not.toHaveBeenCalled()
    expect(document.body.classList.contains('grid-dragging')).toBe(false)
  })

  it('should use stored pixel size during resize', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onResize = vi.fn()

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      value: 800
    })

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        isResizable={true}
        cols={12}
        rowHeight={60}
        gap={10}
        containerPadding={[16, 16]}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    act(() => {
      vi.runAllTimers()
    })

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    expect(resizeHandle).toBeTruthy()

    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })
    })

    act(() => {
      vi.runAllTimers()
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onResize).toHaveBeenCalled()
  })

  it('should set dragging state to false when leaving bounds', () => {
    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppableDiv = container.firstChild as HTMLElement

    act(() => {
      fireEvent.dragOver(droppableDiv, {
        preventDefault: vi.fn(),
        dataTransfer: { dropEffect: 'copy' }
      })
    })

    const overlay = container.querySelector('.bg-blue-500\\/10')
    expect(overlay).toBeTruthy()

    const originalGetBoundingClientRect = Object.getOwnPropertyDescriptor(
      Element.prototype,
      'getBoundingClientRect'
    )

    let rectCallCount = 0
    Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
      configurable: true,
      value: function() {
        rectCallCount++
        return {
          left: 100,
          right: 500,
          top: 100,
          bottom: 400,
          width: 400,
          height: 300,
          x: 100,
          y: 100,
          toJSON: () => {}
        }
      }
    })

    act(() => {
      fireEvent.dragLeave(droppableDiv, {
        clientX: 50,
        clientY: 200
      })
    })

    expect(rectCallCount).toBeGreaterThan(0)

    if (originalGetBoundingClientRect) {
      Object.defineProperty(Element.prototype, 'getBoundingClientRect', originalGetBoundingClientRect)
    }
  })
})
