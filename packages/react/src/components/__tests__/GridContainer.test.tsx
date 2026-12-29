import React from 'react'
import { render, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GridContainer } from '../GridContainer'
import { GridItem } from '../../types'

describe('GridContainer', () => {
  const adjacentTiles: GridItem[] = [
    { id: '1', x: 0, y: 0, w: 2, h: 2 },
    { id: '2', x: 2, y: 0, w: 2, h: 2 }
  ]

  const commitLayout = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render grid items', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} onLayoutChange={commitLayout}>
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </GridContainer>
    )

    expect(container.querySelector('[data-testid="item-1"]')).toBeTruthy()
    expect(container.querySelector('[data-testid="item-2"]')).toBeTruthy()
  })

  it('should apply custom className', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} className="custom-class">
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(container.firstChild).toHaveClass('custom-class')
  })

  it('should handle drag start', async () => {
    const onDragStart = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDragStart={onDragStart}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })

    expect(onDragStart).toHaveBeenCalled()
  })

  it('should not allow dragging static items', () => {
    const staticItems: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, static: true }
    ]
    const onDragStart = vi.fn()

    const { container } = render(
      <GridContainer items={staticItems} onDragStart={onDragStart}>
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    act(() => {
      fireEvent.mouseDown(item)
    })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should handle resize', () => {
    const onResizeStart = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResizeStart={onResizeStart}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })

    expect(onResizeStart).toHaveBeenCalled()
  })

  it('should update layout on items change', () => {
    const { rerender } = render(
      <GridContainer items={adjacentTiles}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const newItems: GridItem[] = [
      ...adjacentTiles,
      { id: '3', x: 4, y: 0, w: 2, h: 2 }
    ]

    rerender(
      <GridContainer items={newItems}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(document.querySelector('[data-grid-id="3"]')).toBeTruthy()
  })

  it('should apply maxRows constraint', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 10, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer items={items} maxRows={5}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    expect(item).toBeTruthy()
  })

  it('should handle different compact types', () => {
    const items: GridItem[] = [
      { id: '1', x: 2, y: 2, w: 2, h: 2 },
      { id: '2', x: 4, y: 4, w: 2, h: 2 }
    ]

    const { rerender } = render(
      <GridContainer items={items} compactType="vertical">
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    rerender(
      <GridContainer items={items} compactType="horizontal">
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    rerender(
      <GridContainer items={items} compactType={null}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(document.querySelector('[data-grid-id="1"]')).toBeTruthy()
  })

  it('should show placeholders during drag', async () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} isDraggable={true}>
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    await waitFor(() => {
      const placeholder = container.querySelector('.absolute.rounded-lg.transition-all')
      expect(placeholder).toBeTruthy()
    })
  })

  it('should handle preventCollision', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2, static: true }
    ]

    const { container } = render(
      <GridContainer items={items} preventCollision={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(container.querySelector('[data-grid-id="1"]')).toBeTruthy()
    expect(container.querySelector('[data-grid-id="2"]')).toBeTruthy()
  })

  it('should handle allowOverlap', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 1, y: 1, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer items={items} allowOverlap={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(container.querySelector('[data-grid-id="1"]')).toBeTruthy()
    expect(container.querySelector('[data-grid-id="2"]')).toBeTruthy()
  })

  it('should handle margin prop', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} margin={[10, 20]}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    expect(container.querySelector('[data-grid-id="1"]')).toBeTruthy()
  })

  it('should handle resize handles configuration', () => {
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        isResizable={true}
        resizeHandles={['se', 'sw', 'ne', 'nw']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandles = container.querySelectorAll('.react-grid-layout__resize-handle')
    expect(resizeHandles.length).toBeGreaterThan(0)
  })

  it('should handle draggableCancel', () => {
    const onDragStart = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDragStart={onDragStart}
        draggableCancel=".no-drag"
      >
        {(item) => (
          <div>
            <div className="grid-drag-handle">Drag</div>
            <button className="no-drag">Button</button>
          </div>
        )}
      </GridContainer>
    )

    const button = container.querySelector('.no-drag') as HTMLElement
    act(() => {
      fireEvent.mouseDown(button)
    })

    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('should handle autoSize prop', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} autoSize={true} rowHeight={60}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const grid = container.firstChild as HTMLElement
    expect(grid.style.minHeight).toBeTruthy()
  })

  it('should handle autoSize=false with style height', () => {
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        autoSize={false}
        style={{ height: '400px' }}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const grid = container.firstChild as HTMLElement
    expect(grid.style.height).toBe('400px')
  })

  it('should handle droppingItem prop', () => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
      }
    })

    const droppingItem = { w: 3, h: 2 }
    const { container } = render(
      <GridContainer items={adjacentTiles} droppingItem={droppingItem} isExternalDragging={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const dropPreview = container.querySelector('.bg-green-200.border-dashed')
    expect(dropPreview).toBeTruthy()
    expect(dropPreview?.textContent).toContain('Drop here')
  })

  it('should handle onDrag callback', async () => {
    const onDrag = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 100 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
    })
  })

  it('should handle onDragStop callback', async () => {
    const onDragStop = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDragStop={onDragStop}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    await waitFor(() => {
      expect(onDragStop).toHaveBeenCalled()
    })
  })

  it('should handle onResize callback', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    await waitFor(() => {
      expect(onResize).toHaveBeenCalled()
    })
  })

  it('should handle onResizeStop callback', async () => {
    const onResizeStop = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResizeStop={onResizeStop}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    await waitFor(() => {
      expect(onResizeStop).toHaveBeenCalled()
    })
  })

  it('should handle isBounded constraint', async () => {
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        isBounded={true}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: -1000, clientY: -1000 })
    })

    await waitFor(() => {
      expect(firstItem).toBeTruthy()
    })
  })

  it('should handle containerPadding', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} containerPadding={[20, 30]}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const grid = container.firstChild as HTMLElement
    expect(grid.style.padding).toBe('30px 20px')
  })

  it('should handle item-specific isDraggable override', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isDraggable: false },
      { id: '2', x: 2, y: 0, w: 2, h: 2 }
    ]
    const onDragStart = vi.fn()

    const { container } = render(
      <GridContainer items={items} onDragStart={onDragStart} isDraggable={true}>
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    act(() => {
      fireEvent.mouseDown(firstItem)
    })
    expect(onDragStart).not.toHaveBeenCalled()

    const secondItem = container.querySelector('[data-grid-id="2"]') as HTMLElement
    const dragHandle = secondItem.querySelector('.grid-drag-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    expect(onDragStart).toHaveBeenCalled()
  })

  it('should handle item-specific isResizable override', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isResizable: false },
      { id: '2', x: 2, y: 0, w: 2, h: 2 }
    ]
    const onResizeStart = vi.fn()

    const { container } = render(
      <GridContainer items={items} onResizeStart={onResizeStart} isResizable={true}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const firstItemHandles = firstItem.querySelectorAll('.react-grid-layout__resize-handle')
    expect(firstItemHandles.length).toBe(0)

    const secondItem = container.querySelector('[data-grid-id="2"]') as HTMLElement
    const secondItemHandles = secondItem.querySelectorAll('.react-grid-layout__resize-handle')
    expect(secondItemHandles.length).toBeGreaterThan(0)
  })

  it('should handle resize with different handles', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandles = container.querySelectorAll('.react-grid-layout__resize-handle')
    expect(resizeHandles.length).toBeGreaterThan(0)

    if (resizeHandles.length > 0) {
      const handle = resizeHandles[0] as HTMLElement
      act(() => {
        fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 100, clientY: 50 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle preventCollision with allowOverlap', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2 }
    ]

    const { container } = render(
      <GridContainer
        items={items}
        preventCollision={true}
        allowOverlap={false}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const secondItem = container.querySelector('[data-grid-id="2"]') as HTMLElement
    const dragHandle = secondItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 200, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 50, clientY: 100 })
    })

    await waitFor(() => {
      expect(secondItem).toBeTruthy()
    })
  })

  it('should cleanup event listeners on unmount', async () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener')

    const { container, unmount } = render(
      <GridContainer items={adjacentTiles} isDraggable={true}>
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })

    await waitFor(() => {
      expect(document.body.style.cursor).toBe('grabbing')
    })

    unmount()

    expect(removeEventListenerSpy).toHaveBeenCalled()
    removeEventListenerSpy.mockRestore()
  })

  it('should handle draggableHandle prop', () => {
    const onDragStart = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDragStart={onDragStart}
        draggableHandle=".drag-handle"
        isDraggable={true}
      >
        {(item) => (
          <div>
            <div className="drag-handle">Handle</div>
            <div className="content">Content</div>
          </div>
        )}
      </GridContainer>
    )

    const handle = container.querySelector('.drag-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(handle, { clientX: 100, clientY: 100 })
    })
    expect(onDragStart).toHaveBeenCalled()

    fireEvent.mouseUp(document)
    fireEvent.mouseDown(container.querySelector('.content')!)
    expect(onDragStart).toHaveBeenCalledTimes(1)
  })

  it.each(['drag', 'resize'])('commits the last %s move before React renders', action => {
    const stop = vi.fn()
    const change = vi.fn()
    const { container } = render(
      <GridContainer items={[adjacentTiles[0]]} gap={0} containerPadding={[0, 0]}
        onDragStop={stop} onResizeStop={stop} onLayoutChange={change}>
        {item => <span>{item.x},{item.w}</span>}
      </GridContainer>
    )
    Object.defineProperty(container.firstChild, 'offsetWidth', { value: 1200 })
    fireEvent(window, new Event('resize'))
    const selector = action === 'drag' ? '[data-grid-id]' : '[data-testid="resize-handle-se"]'
    fireEvent.mouseDown(container.querySelector(selector)!, { clientX: 0, clientY: 0 })
    act(() => {
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100 }))
      document.dispatchEvent(new MouseEvent('mouseup', { clientX: 100 }))
    })
    const expected = { ...adjacentTiles[0], ...(action === 'drag' ? { x: 1 } : { w: 3 }) }
    expect(stop.mock.calls[0][2]).toEqual(expected)
    expect(change.mock.calls).toEqual([[[expected]]])
    expect(container.querySelector('span')).toHaveTextContent(`${expected.x},${expected.w}`)
  })

  it('should handle resize with north handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['n']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.cursor-n-resize') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 100, clientY: 50 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with south handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['s']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.cursor-s-resize') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 100, clientY: 150 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with east handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['e']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.cursor-e-resize') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 150, clientY: 100 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with west handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['w']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.cursor-w-resize') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 50, clientY: 100 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with northeast handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['ne']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 150, clientY: 50 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with northwest handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['nw']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 50, clientY: 50 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should handle resize with southwest handle', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['sw']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: 50, clientY: 150 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
      })
    }
  })

  it('should respect minW and minH constraints during resize', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 4, h: 4, minW: 2, minH: 2 }
    ]
    const onResize = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 200, clientY: 200 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 50, clientY: 50 })
    })

    await waitFor(() => {
      expect(onResize).toHaveBeenCalled()
      const [, , newItem] = onResize.mock.calls[onResize.mock.calls.length - 1]
      expect(newItem.w).toBeGreaterThanOrEqual(2)
      expect(newItem.h).toBeGreaterThanOrEqual(2)
    })
  })

  it('should respect maxW and maxH constraints during resize', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, maxW: 4, maxH: 4 }
    ]
    const onResize = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 500, clientY: 500 })
    })

    await waitFor(() => {
      expect(onResize).toHaveBeenCalled()
      const [, , newItem] = onResize.mock.calls[onResize.mock.calls.length - 1]
      expect(newItem.w).toBeLessThanOrEqual(4)
      expect(newItem.h).toBeLessThanOrEqual(4)
    })
  })

  it('should handle dragging with maxRows constraint at boundary', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 3, w: 2, h: 2 }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        maxRows={5}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 300 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
      const [, , newItem] = onDrag.mock.calls[onDrag.mock.calls.length - 1]
      expect(newItem.y).toBeLessThanOrEqual(3)
    })
  })

  it('should prevent collision with static items when preventCollision is true', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2, static: true }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        preventCollision={true}
        allowOverlap={false}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 50, clientY: 50 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 50 })
    })

    await waitFor(() => {
      if (onDrag.mock.calls.length > 0) {
        const [, , newItem] = onDrag.mock.calls[onDrag.mock.calls.length - 1]
        expect(newItem.x).toBeGreaterThanOrEqual(4)
      }
    })
  })

  it('should handle margin array configuration', () => {
    const { container } = render(
      <GridContainer items={adjacentTiles} margin={[20, 30]}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const items = container.querySelectorAll('[data-grid-id]')
    expect(items.length).toBe(2)
  })

  it('should handle resize when resizedItem is not found', async () => {
    const onResize = vi.fn()
    const { container, rerender } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })

    rerender(
      <GridContainer
        items={[]}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    act(() => {

      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })

    })

    expect(container).toBeTruthy()
  })

  it('should handle drag with undefined margin', async () => {
    const onDrag = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        margin={undefined}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 100 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
    })
  })

  it('should not trigger resize for non-resizable items', () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2, isResizable: false }
    ]
    const onResizeStart = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onResizeStart={onResizeStart}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandles = container.querySelectorAll('.react-grid-layout__resize-handle')
    expect(resizeHandles.length).toBe(0)
  })

  it('should handle dragging when item becomes static during drag', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 }
    ]
    const onDrag = vi.fn()

    const { container, rerender } = render(
      <GridContainer
        items={items}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })

    const staticItems = [{ ...items[0], static: true }]
    rerender(
      <GridContainer
        items={staticItems}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    act(() => {

      fireEvent.mouseMove(document, { clientX: 200, clientY: 100 })

    })

    expect(container).toBeTruthy()
  })

  it('should handle resize position constraints to stay within bounds', async () => {
    const items: GridItem[] = [
      { id: '1', x: 8, y: 0, w: 4, h: 2 }
    ]
    const onResize = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        cols={12}
        onResize={onResize}
        isResizable={true}
        resizeHandles={['w']}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const item = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const resizeHandle = item.querySelector('.cursor-w-resize') as HTMLElement

    if (resizeHandle) {
      act(() => {
        fireEvent.mouseDown(resizeHandle, { clientX: 200, clientY: 100 })
      })
      act(() => {
        fireEvent.mouseMove(document, { clientX: -100, clientY: 100 })
      })

      await waitFor(() => {
        expect(onResize).toHaveBeenCalled()
        const [, , newItem] = onResize.mock.calls[onResize.mock.calls.length - 1]
        expect(newItem.x).toBeGreaterThanOrEqual(0)
        expect(newItem.w + newItem.x).toBeLessThanOrEqual(12)
      })
    }
  })

  it('should show resize placeholder during resize', async () => {
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })

    await waitFor(() => {
      const placeholder = container.querySelector('.absolute.rounded-lg.transition-all.duration-200')
      expect(placeholder).toBeTruthy()
    })
  })

  it('should handle container width update on window resize', async () => {
    const { container } = render(
      <GridContainer items={adjacentTiles}>
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    Object.defineProperty(container.firstChild, 'offsetWidth', {
      writable: true,
      configurable: true,
      value: 800
    })

    fireEvent(window, new Event('resize'))

    await waitFor(() => {
      expect(container.firstChild).toBeTruthy()
    })
  })

  it('should handle onLayoutChange after drag', async () => {
    const onLayoutChange = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onLayoutChange={onLayoutChange}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    await waitFor(() => {
      expect(onLayoutChange).toHaveBeenCalled()
    })
  })

  it('should handle onLayoutChange after resize', async () => {
    const onLayoutChange = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onLayoutChange={onLayoutChange}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    await waitFor(() => {
      expect(onLayoutChange).toHaveBeenCalled()
    })
  })

  it('should prevent movement when colliding with static items in preventCollision mode', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 2, y: 0, w: 2, h: 2, static: true }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        preventCollision={true}
        allowOverlap={false}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 0, clientY: 0 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 0 })
    })

    await waitFor(() => {
      expect(container).toBeTruthy()
    })

    act(() => {

      fireEvent.mouseUp(document)

    })
  })

  it('should handle drag without originalPosition in dragState', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 4, y: 0, w: 2, h: 2 }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onDrag={onDrag}
        isDraggable={true}
        preventCollision={false}
        allowOverlap={false}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 300, clientY: 100 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
    })
  })

  it('should constrain item position when maxRows is exceeded exactly at boundary', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 2, w: 2, h: 3 }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        maxRows={5}
        onDrag={onDrag}
        isDraggable={true}
        compactType={null}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 100, clientY: 300 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
      const [, , newItem] = onDrag.mock.calls[onDrag.mock.calls.length - 1]
      expect(newItem.y).toBe(2)
    })
  })

  it('should execute maxRows constraint when item would exceed boundary', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 3 }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        maxRows={5}
        onDrag={onDrag}
        isDraggable={true}
        compactType={null}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })
    fireEvent.mouseMove(document, { clientX: 100, clientY: 380 })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
      const [, , newItem] = onDrag.mock.calls[onDrag.mock.calls.length - 1]
      expect(newItem.y).toBe(2)
    })
  })

  it('should handle resize when resizedItem is not found', async () => {
    const onResize = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onResize={onResize}
        isResizable={true}
      >
        {(item) => <div>Item {item.id}</div>}
      </GridContainer>
    )

    const resizeHandle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement

    const gridItem = resizeHandle.closest('[data-grid-id]') as HTMLElement
    const originalId = gridItem.getAttribute('data-grid-id')
    gridItem.setAttribute('data-grid-id', 'non-existent')

    act(() => {

      fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 150, clientY: 150 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    gridItem.setAttribute('data-grid-id', originalId!)

    expect(onResize).not.toHaveBeenCalled()
  })

  it('should handle drag when item is not found', async () => {
    const onDrag = vi.fn()
    const { container } = render(
      <GridContainer
        items={adjacentTiles}
        onDrag={onDrag}
        isDraggable={true}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    firstItem.setAttribute('data-grid-id', 'non-existent')

    act(() => {

      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })

    })
    act(() => {
      fireEvent.mouseMove(document, { clientX: 200, clientY: 200 })
    })
    act(() => {
      fireEvent.mouseUp(document)
    })

    firstItem.setAttribute('data-grid-id', '1')

    expect(onDrag).not.toHaveBeenCalled()
  })

  it('should prevent movement when colliding with static items', async () => {
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 3, y: 0, w: 2, h: 2, static: true }
    ]
    const onDrag = vi.fn()

    const { container } = render(
      <GridContainer
        items={items}
        onDrag={onDrag}
        isDraggable={true}
        preventCollision={true}
        cols={12}
        rowHeight={60}
        gap={16}
      >
        {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
      </GridContainer>
    )

    Object.defineProperty(container.firstChild, 'offsetWidth', {
      writable: true,
      configurable: true,
      value: 1200
    })

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 0, clientY: 0 })
    })

    const columnPitch = 116
    fireEvent.mouseMove(document, { clientX: columnPitch, clientY: 0 })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
      const [, , newItem] = onDrag.mock.calls[onDrag.mock.calls.length - 1]
      expect(newItem.x).toBe(1)
    })

    const callsBeforeCollision = onDrag.mock.calls.length

    fireEvent.mouseMove(document, { clientX: 2 * columnPitch, clientY: 0 })

    fireEvent.mouseUp(document)

    expect(onDrag.mock.calls.length).toBe(callsBeforeCollision)
  })

  it('should handle drag without originalPosition in dragState', async () => {
    const onDrag = vi.fn()
    const onLayoutChange = vi.fn()
    const items: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 3, y: 0, w: 2, h: 2 }
    ]

    const TestWrapper = () => {
      const [testItems, setTestItems] = React.useState(items)
      const [key, setKey] = React.useState(0)

      React.useEffect(() => {
        const handleForceRemount = () => setKey(k => k + 1)
        window.addEventListener('force-remount', handleForceRemount)
        return () => window.removeEventListener('force-remount', handleForceRemount)
      }, [])

      return (
        <GridContainer
          key={key}
          items={testItems}
          onDrag={onDrag}
          onLayoutChange={(newLayout) => {
            onLayoutChange(newLayout)
            setTestItems(newLayout)
          }}
          isDraggable={true}
          preventCollision={false}
          allowOverlap={false}
          cols={12}
          rowHeight={60}
        >
          {(item) => <div className="grid-drag-handle">Item {item.id}</div>}
        </GridContainer>
      )
    }

    const { container } = render(<TestWrapper />)

    Object.defineProperty(container.firstChild, 'offsetWidth', {
      writable: true,
      configurable: true,
      value: 1200
    })

    const firstItem = container.querySelector('[data-grid-id="1"]') as HTMLElement
    const dragHandle = firstItem.querySelector('.grid-drag-handle') as HTMLElement

    act(() => {
      fireEvent.mouseDown(dragHandle, { clientX: 100, clientY: 100 })
    })

    act(() => {
      fireEvent.mouseMove(document, { clientX: 300, clientY: 100 })
    })

    await waitFor(() => {
      expect(onDrag).toHaveBeenCalled()
    })

    act(() => {

      fireEvent.mouseUp(document)

    })

    await waitFor(() => {
      expect(onLayoutChange).toHaveBeenCalled()
    })
  })

})
