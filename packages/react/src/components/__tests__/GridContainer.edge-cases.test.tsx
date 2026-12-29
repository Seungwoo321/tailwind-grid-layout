import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import React from 'react'
import { GridContainer } from '../GridContainer'

describe('GridContainer / edge-cases', () => {
  it('should handle drag start with non-existent item', () => {
    const onDragStart = vi.fn()

    const TestWrapper = () => {
      const ref = React.useRef<any>(null)
      const [ready, setReady] = React.useState(false)

      React.useEffect(() => {
        if (ref.current) {
          const component = ref.current
          if (component.handleDragStart) {
            component.handleDragStart('non-existent-id', {
              currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
              clientX: 50,
              clientY: 50,
              preventDefault: vi.fn()
            })
          }
          setReady(true)
        }
      }, [])

      return (
        <GridContainer
          ref={ref}
          items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
          onDragStart={onDragStart}
        >
          {(item) => <div>{item.id}</div>}
        </GridContainer>
      )
    }

    render(<TestWrapper />)

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should handle drag move when container ref is null', () => {
    const onDrag = vi.fn()

    const { container, unmount } = render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        onDrag={onDrag}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const tileElement = container.querySelector('[data-grid-id="1"]')

    act(() => {
      if (tileElement) {
        fireEvent.mouseDown(tileElement, { button: 0, clientX: 0, clientY: 0 })
      }
    })

    unmount()

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    })

    expect(onDrag).not.toHaveBeenCalled()
  })

  it('should handle resize start with non-existent item', () => {
    const onResizeStart = vi.fn()

    const TestWrapper = () => {
      const ref = React.useRef<any>(null)

      React.useEffect(() => {
        if (ref.current && ref.current.handleResizeStart) {
          ref.current.handleResizeStart('non-existent-id', 'se', {
            currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
            clientX: 50,
            clientY: 50,
            preventDefault: vi.fn(),
            stopPropagation: vi.fn()
          })
        }
      }, [])

      return (
        <GridContainer
          ref={ref}
          items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
          isResizable={true}
          onResizeStart={onResizeStart}
        >
          {(item) => <div>{item.id}</div>}
        </GridContainer>
      )
    }

    render(<TestWrapper />)

    expect(onResizeStart).not.toHaveBeenCalled()
  })

  it('should handle container unmount during active drag', () => {
    const onDrag = vi.fn()
    const onDragStop = vi.fn()

    const TestComponent = () => {
      const [mounted, setMounted] = React.useState(true)

      if (!mounted) return <div>Unmounted</div>

      return (
        <>
          <button onClick={() => setMounted(false)}>Unmount</button>
          <GridContainer
            items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
            onDrag={onDrag}
            onDragStop={onDragStop}
          >
            {(item) => <div>{item.id}</div>}
          </GridContainer>
        </>
      )
    }

    const { container, getByText } = render(<TestComponent />)

    const tileElement = container.querySelector('[data-grid-id="1"]')
    act(() => {
      if (tileElement) {
        fireEvent.mouseDown(tileElement, { button: 0, clientX: 0, clientY: 0 })
      }
    })

    act(() => {
      fireEvent.click(getByText('Unmount'))
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
      fireEvent.mouseUp(document)
    })

    expect(getByText('Unmounted')).toBeInTheDocument()
  })
})
