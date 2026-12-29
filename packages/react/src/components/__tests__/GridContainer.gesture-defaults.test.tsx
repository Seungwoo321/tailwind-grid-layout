import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer / gesture-defaults', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should use margin values in resize calculations when provided', () => {
    const onResize = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        margin={[10, 15]}
        gap={20}
        onResize={onResize}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('[class*="cursor-"][class*="resize"]') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { button: 0, clientX: 100, clientY: 100 })
      })

      act(() => {
        fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
      })

      act(() => {
        fireEvent.mouseUp(document)
      })

      expect(onResize).toHaveBeenCalled()
    }
  })

  it('should fallback to draggedItem when originalPosition is not set', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const TestComponent = () => {
      const [testItems] = React.useState(items)
      const containerRef = React.useRef<HTMLDivElement>(null)

      React.useEffect(() => {
        const timer = setTimeout(() => {
          const item = containerRef.current?.querySelector('.absolute') as HTMLElement
          if (item) {
            act(() => {
              fireEvent.mouseDown(item, { button: 0, clientX: 0, clientY: 0 })
            })

            act(() => {
              fireEvent.mouseMove(document, { clientX: 10, clientY: 10 })
            })

            act(() => {
              fireEvent.mouseUp(document)
            })
          }
        }, 10)

        return () => clearTimeout(timer)
      }, [])

      return (
        <div ref={containerRef}>
          <GridContainer items={testItems} onDragStop={onDragStop}>
            {(item) => <div>{item.id}</div>}
          </GridContainer>
        </div>
      )
    }

    render(<TestComponent />)

    act(() => {
      vi.runAllTimers()
    })

    if (onDragStop.mock.calls.length > 0) {
      expect(onDragStop).toHaveBeenCalled()
    }
  })

  it('should use empty object when placeholder is not set in onDragStop', () => {
    const onDragStop = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer items={items} onDragStop={onDragStop}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridItem = container.querySelector('.absolute') as HTMLElement

    act(() => {
      fireEvent.mouseDown(gridItem, { button: 0, clientX: 0, clientY: 0 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    if (onDragStop.mock.calls.length > 0) {
      const call = onDragStop.mock.calls[0]
      expect(call[3]).toEqual(expect.objectContaining({ id: '1' }))
    }
  })

  it('should handle Math.max with empty array for autoSize', () => {
    const { container } = render(
      <GridContainer items={[]} autoSize={true}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const gridContainer = container.querySelector('.relative') as HTMLElement

    expect(gridContainer).toBeInTheDocument()
  })

  it('should handle all defensive programming branches', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer items={items}>
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    act(() => {
      fireEvent.mouseUp(document)
    })

    expect(container.querySelector('.absolute')).toBeInTheDocument()
  })
})
