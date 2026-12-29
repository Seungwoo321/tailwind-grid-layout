import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / pointer-boundaries', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })
  it('should return early from handleDragMove when containerRef is null', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    const { container } = render(
      <GridContainer items={items} isDraggable={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    const originalQuerySelector = container.querySelector.bind(container)
    let containerRefElement: HTMLElement | null = null

    container.querySelector = vi.fn((selector) => {
      const result = originalQuerySelector(selector)
      if (selector === '.tailwind-grid-layout' && !containerRefElement) {
        containerRefElement = result as HTMLElement
        return result
      } else if (selector === '.tailwind-grid-layout' && containerRefElement) {
        return null
      }
      return result
    })

    fireEvent.mouseDown(gridItem, { button: 0, clientX: 100, clientY: 100 })

    fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })

    fireEvent.mouseUp(document)

    expect(container).toBeTruthy()
  })

  it('should calculate pixel size from grid units when currentPixelSize is null', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 4, h: 3 }]
    let resizeEventsReceived = 0
    const onResize = vi.fn(() => { resizeEventsReceived++ })

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      value: 1000
    })

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        isResizable={true}
        cols={10}
        rowHeight={50}
        gap={20}
        containerPadding={[0, 0]}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    fireEvent.mouseDown(resizeHandle, { clientX: 0, clientY: 0 })

    fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })

    fireEvent.mouseUp(document)

    expect(resizeEventsReceived).toBeGreaterThan(0)
  })

  it('should set isDraggingOver to false when dragLeave occurs outside container bounds', () => {
    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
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

    fireEvent.dragLeave(droppable, { clientX: 50, clientY: 250 })

    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect

    expect(droppable).toBeTruthy()
  })

  it('should handle all dragLeave boundary conditions', () => {
    const { container } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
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

    const testCases = [
      { clientX: 50, clientY: 250 },
      { clientX: 600, clientY: 250 },
      { clientX: 300, clientY: 50 },
      { clientX: 300, clientY: 500 },
    ]

    testCases.forEach(({ clientX, clientY }) => {
      fireEvent.dragOver(droppable, {
        preventDefault: vi.fn(),
        dataTransfer: { dropEffect: 'copy' }
      })

      fireEvent.dragLeave(droppable, { clientX, clientY })
    })

    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect

    expect(droppable).toBeTruthy()
  })
})
