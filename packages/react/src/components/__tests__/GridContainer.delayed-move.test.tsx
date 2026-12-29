import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / delayed-move', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should ignore a delayed move after unmount', async () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onDrag = vi.fn()

    let dragHandler: ((e: MouseEvent) => void) | null = null

    const originalAddEventListener = document.addEventListener
    document.addEventListener = vi.fn((event: string, handler: any) => {
      if (event === 'mousemove' && !dragHandler) {
        dragHandler = handler
      }
      return originalAddEventListener.call(document, event, handler)
    })

    const { container, rerender } = render(
      <GridContainer items={items} isDraggable={true} onDrag={onDrag}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    expect(gridItem).toBeTruthy()

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 100, clientY: 100 })
    })

    expect(dragHandler).toBeTruthy()

    const NullRefComponent = () => {
      const [showGrid, setShowGrid] = React.useState(true)

      React.useEffect(() => {
        if (showGrid && dragHandler) {
          setTimeout(() => {
            setShowGrid(false)
            setTimeout(() => {
              if (dragHandler) {
                const moveEvent = new MouseEvent('mousemove', {
                  clientX: 200,
                  clientY: 200,
                  bubbles: true
                })
                dragHandler(moveEvent)
              }
            }, 0)
          }, 0)
        }
      }, [showGrid])

      if (!showGrid) return <div>Unmounted</div>

      return (
        <GridContainer items={items} isDraggable={true} onDrag={onDrag}>
          {(item) => <div>Item {item.id}</div>}
        </GridContainer>
      )
    }

    rerender(<NullRefComponent />)

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10))
    })

    expect(onDrag).not.toHaveBeenCalled()

    document.addEventListener = originalAddEventListener
  })
})
