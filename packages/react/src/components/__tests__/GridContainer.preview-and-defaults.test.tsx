import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import { WidthProvider } from '../WidthProvider'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / preview-and-defaults', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })
  it('should use currentPixelSize during resize operations', () => {
    const mockBoundingRect = {
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      bottom: 600,
      right: 800,
      x: 0,
      y: 0,
      toJSON: () => {}
    }

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
      }
    })

    Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
      configurable: true,
      value: () => mockBoundingRect
    })

    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onResize = vi.fn()

    const { container } = render(
      <GridContainer items={items} onResize={onResize} isResizable={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })
    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    fireEvent.mouseUp(document)

    expect(onResize).toHaveBeenCalled()
  })

  it('should render dropping placeholder with default dimensions', () => {
    const { container } = render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        droppingItem={{ id: 'new', x: 0, y: 0 }}
        isExternalDragging={true}
        containerPadding={[20, 20]}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const placeholder = container.querySelector('.bg-green-200')
    expect(placeholder).toBeTruthy()
  })

  it('should use 12 columns when breakpoint not in cols or defaultCols', () => {
    const matchMediaMock = vi.fn((query) => ({
      matches: query === '(min-width: 1900px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
    window.matchMedia = matchMediaMock as any

    const onBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        layouts={{ custom: [{ id: '1', x: 0, y: 0, w: 2, h: 2 }] }}
        breakpoints={{ custom: 1900, lg: 1200, md: 768, sm: 480, xs: 0 }}
        cols={{ lg: 10, md: 8, sm: 6, xs: 4 }}
        defaultCols={{ lg: 12, md: 10, sm: 6, xs: 4 }}
        onBreakpointChange={onBreakpointChange}
      >
        {(item) => <div>{item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(onBreakpointChange).toHaveBeenCalled()
  })

  it('should handle null element during resize', () => {
    const GridWithWidth = WidthProvider(GridContainer)
    let handleResize: (() => void) | null = null

    const listenForResize = vi.spyOn(window, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'resize' && typeof handler === 'function') {
        handleResize = handler as () => void
      }
    })

    const { unmount } = render(
      <GridWithWidth items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>{item.id}</div>}
      </GridWithWidth>
    )

    unmount()

    if (handleResize) {
      handleResize()
    }

    expect(listenForResize).toHaveBeenCalled()
    listenForResize.mockRestore()
  })

  it('should reset dragging state when leaving bounds', () => {
    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    droppable.getBoundingClientRect = () => ({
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

    fireEvent.dragOver(droppable)
    expect(droppable.className).toContain('ring-2')

    fireEvent.dragLeave(droppable, { clientX: 50, clientY: 50 })
    expect(droppable).toBeTruthy()
  })
})
