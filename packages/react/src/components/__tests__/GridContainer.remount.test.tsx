import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / remount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('should handle null containerRef during drag move', () => {
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]
    const onDrag = vi.fn()
    const onDragStop = vi.fn()

    const TestWrapper = () => {
      const [mounted, setMounted] = React.useState(true)

      const [isDragging, setIsDragging] = React.useState(false)

      React.useEffect(() => {
        if (isDragging && mounted) {
          const timer = setTimeout(() => {
            setMounted(false)
          }, 10)
          return () => clearTimeout(timer)
        }
      }, [isDragging, mounted])

      React.useEffect(() => {
        if (isDragging && !mounted) {
          const moveEvent = new MouseEvent('mousemove', {
            clientX: 300,
            clientY: 300,
            bubbles: true
          })
          document.dispatchEvent(moveEvent)
        }
      }, [isDragging, mounted])

      if (!mounted) {
        return <div>Unmounted</div>
      }

      return (
        <GridContainer
          items={items}
          isDraggable={true}
          onDrag={onDrag}
          onDragStop={onDragStop}
          onDragStart={() => setIsDragging(true)}
        >
          {(item) => <div>Item {item.id}</div>}
        </GridContainer>
      )
    }

    const { container } = render(<TestWrapper />)

    const gridItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    expect(gridItem).toBeTruthy()

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 100, clientY: 100 })
    })

    act(() => {
      vi.advanceTimersByTime(20)
    })

    expect(container.textContent).toBe('Unmounted')

    expect(onDrag).not.toHaveBeenCalled()

    act(() => {
      fireEvent.mouseUp(document)
    })
  })
})
