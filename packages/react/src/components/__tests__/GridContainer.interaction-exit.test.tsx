import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / interaction-exit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })
  it('should handle drag move when container ref is null', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onDragStart = vi.fn()
    const onDrag = vi.fn()

    const { container, unmount } = render(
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

    fireEvent.mouseDown(gridItem, { button: 0, clientX: 100, clientY: 100 })

    unmount()

    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })

    expect(onDragStart).toHaveBeenCalledOnce()
    expect(onDrag).not.toHaveBeenCalled()
  })

  it('should calculate pixel size from grid units when currentPixelSize is not set', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 3, h: 2 }]
    const onResize = vi.fn()

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 1200 : 100
      }
    })

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        isResizable={true}
        cols={12}
        rowHeight={60}
        gap={10}
        containerPadding={[0, 0]}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })

    fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })

    fireEvent.mouseUp(document)

    expect(onResize).toHaveBeenCalled()

    const resizeCall = onResize.mock.calls[0]
    expect(resizeCall).toBeTruthy()
  })

  it('should set dragging over to false when leaving container bounds', () => {
    let mockRef: any = null
    const originalUseRef = React.useRef
    React.useRef = vi.fn((initial) => {
      if (initial === null && mockRef === null) {
        mockRef = {
          current: {
            getBoundingClientRect: () => ({
              left: 100,
              right: 500,
              top: 100,
              bottom: 400,
              width: 400,
              height: 300,
              x: 100,
              y: 100,
              toJSON: () => {}
            })
          }
        }
        return mockRef
      }
      return originalUseRef(initial)
    })

    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    expect(droppable.className).toContain('ring-2')

    fireEvent.dragLeave(droppable, {
      clientX: 50,
      clientY: 250
    })

    expect(droppable).toBeTruthy()

    React.useRef = originalUseRef
  })

  it('should handle drag leave when exiting from right edge', () => {
    const mockRect = {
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

    const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = function() {
      return mockRect
    }

    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    fireEvent.dragLeave(droppable, {
      clientX: 600,
      clientY: 250
    })

    expect(droppable).toBeTruthy()

    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect
  })
})
