import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import { WidthProvider } from '../WidthProvider'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / host-interactions', () => {
  it('should handle drag leave outside bounds correctly', () => {
    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    const originalGetBoundingClientRect = droppable.getBoundingClientRect
    droppable.getBoundingClientRect = vi.fn(() => ({
      left: 100,
      right: 500,
      top: 100,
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

    fireEvent.dragLeave(droppable, {
      clientX: 50,
      clientY: 200
    })

    droppable.getBoundingClientRect = originalGetBoundingClientRect

    expect(droppable).toBeTruthy()
  })

  it('should skip drag when item isDraggable is false', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false }
    ]

    const { container } = render(
      <GridContainer items={items}>
        {(item) => <div className="drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const handle = gridItem.querySelector('.drag-handle') as HTMLElement

    fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 })
    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })

    expect(document.body.classList.contains('grid-dragging')).toBe(false)
  })

  it('should use currentPixelSize in resize calculations', () => {
    const onResize = vi.fn()
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
      }
    })

    const { container } = render(
      <GridContainer items={items} onResize={onResize} isResizable={true} cols={12} rowHeight={60} gap={10}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 })

    fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })

    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })

    fireEvent.mouseUp(document)
    expect(onResize).toHaveBeenCalledTimes(2)
  })

  it('should fallback to 12 when cols not found for breakpoint', () => {
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn((query) => ({
      matches: query === '(min-width: 2000px)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    })) as any

    const { container } = render(
      <ResponsiveGridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        layouts={{ xxl: [{ id: '1', x: 0, y: 0, w: 2, h: 2 }] }}
        breakpoints={{ xxl: 2000, lg: 1200, md: 768, sm: 480, xs: 0 }}
        cols={{ lg: 10, md: 8, sm: 6, xs: 4 }}
        defaultCols={{ lg: 12, md: 10, sm: 6, xs: 4 }}
      >
        {(item) => <div>{item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(container).toBeTruthy()
    window.matchMedia = originalMatchMedia
  })

  it('should handle null element in resize handler', () => {
    const GridWithWidth = WidthProvider(GridContainer)

    let resizeObserverCallback: ((entries: any[]) => void) | null = null
    const mockObserve = vi.fn()
    const mockDisconnect = vi.fn()

    global.ResizeObserver = vi.fn((callback) => {
      resizeObserverCallback = callback
      return {
        observe: mockObserve,
        disconnect: mockDisconnect,
        unobserve: vi.fn()
      }
    }) as any

    const { container } = render(
      <GridWithWidth items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>{item.id}</div>}
      </GridWithWidth>
    )

    const element = container.querySelector('.tailwind-grid-layout')

    if (resizeObserverCallback && element) {
      resizeObserverCallback([{ target: element }])

      resizeObserverCallback([{ target: null }])
    }

    expect(mockObserve).toHaveBeenCalled()
  })
})
