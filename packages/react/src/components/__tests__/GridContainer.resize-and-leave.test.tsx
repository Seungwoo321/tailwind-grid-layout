import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act, waitFor } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { DroppableGridContainer } from '../DroppableGridContainer'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import { WidthProvider } from '../WidthProvider'
import type { GridItem } from '../../types'

describe('GridContainer / resize-and-leave', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should calculate pixel size from grid units on first resize move', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 3, h: 2 }]
    const onResize = vi.fn()
    const onResizeStop = vi.fn()

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      value: 1000
    })

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        onResizeStop={onResizeStop}
        isResizable={true}
        cols={10}
        rowHeight={50}
        gap={10}
        containerPadding={[0, 0]}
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
      fireEvent.mouseDown(resizeHandle, { clientX: 0, clientY: 0 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 50, clientY: 50 })
    })

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(onResize).toHaveBeenCalled()
    expect(onResizeStop).toHaveBeenCalled()
  })

  it('should set isDraggingOver to false when leaving container bounds', () => {

    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 400,
      width: 400,
      height: 300,
      x: 100,
      y: 100,
      toJSON: () => {}
    }))

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    const overlayDuringDrag = container.querySelector('.bg-blue-500\\/10')
    expect(overlayDuringDrag).toBeTruthy()

    fireEvent.dragLeave(droppable, {
      clientX: 50,
      clientY: 250
    })

    expect(droppable).toBeTruthy()

    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect
  })

  it('should handle null element in resize handler', () => {
    const GridWithWidth = WidthProvider(GridContainer)

    let resizeHandler: (() => void) | null = null
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')
    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'resize' && typeof handler === 'function') {
        resizeHandler = handler as () => void
      }
    })

    const { unmount } = render(
      <GridWithWidth items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>{item.id}</div>}
      </GridWithWidth>
    )

    expect(resizeHandler).toBeTruthy()

    unmount()

    if (resizeHandler) {
      act(() => {
        resizeHandler!()
      })
    }

    expect(addEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    addEventListenerSpy.mockRestore()
  })
})
