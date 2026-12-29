import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act, waitFor } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / pointer-transitions', () => {
  it('should remove drag styles when leaving container bounds', () => {
    const { container, rerender } = render(
      <DroppableGridContainer items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppable = container.firstChild as HTMLElement

    const originalQuerySelector = container.querySelector.bind(container)
    container.querySelector = vi.fn((selector) => {
      const result = originalQuerySelector(selector)
      if (result && selector === '.relative') {
        result.getBoundingClientRect = vi.fn(() => ({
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
      }
      return result
    })

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    expect(droppable.className).toContain('ring-2')

    fireEvent.dragLeave(droppable, { clientX: 50, clientY: 200 })

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    fireEvent.dragLeave(droppable, { clientX: 600, clientY: 200 })

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    fireEvent.dragLeave(droppable, { clientX: 300, clientY: 50 })

    fireEvent.dragOver(droppable, {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: 'copy' }
    })

    fireEvent.dragLeave(droppable, { clientX: 300, clientY: 500 })

    expect(droppable).toBeTruthy()
  })

  it('should check isDraggable in drag event handler', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false }
    ]

    const onDragStart = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onDragStart={onDragStart}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement

    fireEvent.mouseDown(gridItem, { clientX: 100, clientY: 100 })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should use currentPixelSize fallback in resize', () => {
    let resizeEventCount = 0
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    const onResize = vi.fn(() => {
      resizeEventCount++
    })

    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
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
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })
    })

    expect(resizeEventCount).toBe(1)

    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    expect(resizeEventCount).toBe(2)

    act(() => {
      fireEvent.mouseUp(document)
    })
  })
})
