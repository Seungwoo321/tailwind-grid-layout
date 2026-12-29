import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / captured-listeners', () => {
  it('should handle null containerRef in handleDragMove', async () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onDrag = vi.fn()

    const capturedListeners: EventListener[] = []
    const originalAddEventListener = document.addEventListener
    document.addEventListener = vi.fn((event: string, handler: EventListener) => {
      if (event === 'mousemove') {
        capturedListeners.push(handler)
      }
      originalAddEventListener.call(document, event, handler)
    })

    const { container, unmount } = render(
      <GridContainer items={items} isDraggable={true} onDrag={onDrag}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]')!
    act(() => {
      fireEvent.mouseDown(gridItem, { clientX: 100, clientY: 100 })
    })

    expect(capturedListeners.length).toBeGreaterThan(0)

    unmount()

    act(() => {
      const moveEvent = new MouseEvent('mousemove', { clientX: 200, clientY: 200 })
      capturedListeners.forEach(handler => handler(moveEvent))
    })

    expect(onDrag).not.toHaveBeenCalled()

    document.addEventListener = originalAddEventListener
  })
})
