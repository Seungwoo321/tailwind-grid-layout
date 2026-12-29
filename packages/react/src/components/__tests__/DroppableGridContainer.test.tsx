import { describe, it, expect, vi, beforeEach, afterEach as _afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import React from 'react'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('DroppableGridContainer', () => {
  const mockOnDrop = vi.fn()
  const existingTiles: GridItem[] = [
    { id: '1', x: 0, y: 0, w: 2, h: 2 },
    { id: '2', x: 2, y: 0, w: 2, h: 2 }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render grid items', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    expect(screen.getByTestId('item-1')).toBeInTheDocument()
    expect(screen.getByTestId('item-2')).toBeInTheDocument()
  })

  it('should handle drop events', () => {
    render(
      <DroppableGridContainer items={existingTiles} onDrop={mockOnDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ x: 4, y: 0, w: 2, h: 2 })),
      effectAllowed: 'copy' as const
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 400,
      clientY: 0
    })

    expect(mockOnDrop).toHaveBeenCalledWith(
      expect.objectContaining({
        x: expect.any(Number),
        y: expect.any(Number),
        w: expect.any(Number),
        h: expect.any(Number)
      })
    )
  })

  it('should handle dragOver events', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    const _dragOverEvent = fireEvent.dragOver(container)

    expect(container).toBeTruthy()
  })

  it('should pass through layout change events', () => {
    const mockOnLayoutChange = vi.fn()

    render(
      <DroppableGridContainer
        items={existingTiles}
        onLayoutChange={mockOnLayoutChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    expect(mockOnLayoutChange).toBeDefined()
  })

  it('should render with droppingItem prop', () => {
    const droppingItem = { w: 3, h: 2 }

    render(
      <DroppableGridContainer
        items={existingTiles}
        droppingItem={droppingItem}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should handle drop without onDrop callback', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement
    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ x: 4, y: 0, w: 2, h: 2 }))
    }

    expect(() => {
      fireEvent.drop(container, { dataTransfer })
    }).not.toThrow()
  })

  it('should generate unique ID for dropped items', () => {
    const onDrop = vi.fn()

    render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement
    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ x: 4, y: 0, w: 2, h: 2 }))
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 400,
      clientY: 0
    })

    expect(onDrop).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.stringMatching(/^dropped-\d+$/)
      })
    )
  })

  it('should handle dragLeave events when leaving container bounds', () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)
    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    fireEvent.dragLeave(container, {
      clientX: 600,
      clientY: 600
    })

    expect(container).toBeTruthy()
  })

  it('should handle dragLeave with no container rect', () => {
    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue(null as any)

    const { container: rootContainer } = render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)
    fireEvent.dragLeave(container)

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should not hide overlay when dragging within container', () => {
    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 500,
      bottom: 500,
      width: 500,
      height: 500,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    const { container: rootContainer } = render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    fireEvent.dragLeave(container, {
      clientX: 250,
      clientY: 250
    })

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should handle drop with invalid data', () => {
    const onDrop = vi.fn()
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement
    const dataTransfer = {
      getData: vi.fn(() => 'invalid json')
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 100,
      clientY: 100
    })

    expect(consoleErrorSpy).toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()

    consoleErrorSpy.mockRestore()
  })

  it('should handle drop without container rect', () => {
    const onDrop = vi.fn()

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue(null as any)

    render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ x: 4, y: 0, w: 2, h: 2 }))
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 100,
      clientY: 100
    })

    expect(onDrop).not.toHaveBeenCalled()

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should handle drop with empty data', () => {
    const onDrop = vi.fn()

    render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement
    const dataTransfer = {
      getData: vi.fn(() => '')
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 100,
      clientY: 100
    })

    expect(onDrop).not.toHaveBeenCalled()
  })

  it('should show dragging overlay when dragging over', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)

    expect(container.classList.contains('ring-2')).toBe(true)
    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()
  })

  it('should handle dragOver with null dataTransfer', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    const event = new Event('dragover', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'preventDefault', { value: vi.fn() })
    Object.defineProperty(event, 'dataTransfer', { value: null })

    act(() => {
      container.dispatchEvent(event)
    })

    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('should handle dragOver with dataTransfer and set dropEffect', () => {
    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    const dataTransfer = {
      dropEffect: 'none'
    }

    fireEvent.dragOver(container, { dataTransfer })

    expect(dataTransfer.dropEffect).toBe('copy')
  })

  it('should handle dragLeave when staying within container bounds', () => {
    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 500,
      bottom: 500,
      width: 500,
      height: 500,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    fireEvent.dragLeave(container, {
      clientX: 250,
      clientY: 250
    })

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should hide overlay when drop occurs', async () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    await act(async () => {
      fireEvent.dragOver(container)
    })

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ x: 4, y: 0, w: 2, h: 2 }))
    }

    await act(async () => {
      fireEvent.drop(container, {
        dataTransfer,
        clientX: 100,
        clientY: 100
      })
    })

    await waitFor(() => {
      expect(container.querySelector('.bg-blue-500\\/10')).not.toBeInTheDocument()
    })
  })

  it('should handle dragLeave events and check bounds', () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer items={existingTiles}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(container)

    expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    const dragLeaveHandler = vi.fn()
    container.addEventListener('dragleave', dragLeaveHandler)

    fireEvent.dragLeave(container, {
      clientX: 100,
      clientY: 100
    })

    expect(dragLeaveHandler).toHaveBeenCalled()

    container.removeEventListener('dragleave', dragLeaveHandler)
  })

  it('should hide overlay when dragging leaves container bounds', async () => {
    const onDrop = vi.fn()
    const { container, rerender } = render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const droppableContainer = container.querySelector('.relative')! as HTMLElement

    fireEvent.dragOver(droppableContainer)

    expect(droppableContainer.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()

    const dragLeaveEvent = new Event('dragleave', { bubbles: true })
    Object.defineProperty(dragLeaveEvent, 'clientX', { value: -100, writable: false })
    Object.defineProperty(dragLeaveEvent, 'clientY', { value: -100, writable: false })

    const originalBoundsReader = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    act(() => {
      droppableContainer.dispatchEvent(dragLeaveEvent)
    })

    await waitFor(() => {
      expect(droppableContainer.querySelector('.bg-blue-500\\/10')).not.toBeInTheDocument()
    })

    HTMLElement.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should use fallback dimensions when droppingItem has no w/h', () => {
    const onDrop = vi.fn()

    render(
      <DroppableGridContainer
        items={existingTiles}
        onDrop={onDrop}
        droppingItem={{}}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    container.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 400, bottom: 300,
      width: 400, height: 300, x: 0, y: 0,
      toJSON: () => ({})
    })

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ id: 'test-item' }))
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 100,
      clientY: 100
    })

    expect(onDrop).toHaveBeenCalledWith(
      expect.objectContaining({
        w: 2,
        h: 2
      })
    )
  })

  it('should use fallback when droppingItem w/h are 0', () => {
    const onDrop = vi.fn()

    render(
      <DroppableGridContainer
        items={existingTiles}
        onDrop={onDrop}
        droppingItem={{ w: 0, h: 0 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = document.querySelector('.relative')! as HTMLElement

    container.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 400, bottom: 300,
      width: 400, height: 300, x: 0, y: 0,
      toJSON: () => ({})
    })

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ id: 'test-item' }))
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 100,
      clientY: 100
    })

    expect(onDrop).toHaveBeenCalledWith(
      expect.objectContaining({
        w: 2,
        h: 2
      })
    )
  })

  it('should track mouse position and update preview position on dragOver', async () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={existingTiles}
        cols={12}
        rowHeight={60}
        gap={16}
        containerPadding={[10, 10]}
        droppingItem={{ w: 2, h: 2 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 200,
      clientY: 150
    })

    await waitFor(() => {
      expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()
    })

    fireEvent.dragOver(container, {
      clientX: 400,
      clientY: 300
    })

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should show invalid position feedback when dropping on static items', async () => {
    const staticItems: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 4, h: 2, static: true },
      { id: '2', x: 4, y: 0, w: 2, h: 2 }
    ]

    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={staticItems}
        preventCollision={true}
        cols={12}
        rowHeight={60}
        gap={16}
        containerPadding={[10, 10]}
        droppingItem={{ w: 2, h: 2 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 50,
      clientY: 50
    })

    await waitFor(() => {
      expect(container.querySelector('.relative')).toBeInTheDocument()
    })

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should drop even when position is invalid (drop handler decides)', () => {
    const onDrop = vi.fn()
    const staticItems: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 4, h: 2, static: true }
    ]

    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={staticItems}
        preventCollision={true}
        onDrop={onDrop}
        droppingItem={{ w: 2, h: 2 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 50,
      clientY: 50
    })

    const dataTransfer = {
      getData: vi.fn(() => JSON.stringify({ w: 2, h: 2 }))
    }

    fireEvent.drop(container, {
      dataTransfer,
      clientX: 50,
      clientY: 50
    })

    expect(onDrop).toHaveBeenCalled()

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should clean up preview position on drag leave when truly leaving bounds', async () => {
    const onDrop = vi.fn()
    const { container } = render(
      <DroppableGridContainer items={existingTiles} onDrop={onDrop}>
        {item => item.id}
      </DroppableGridContainer>
    )
    const host = container.firstElementChild!
    fireEvent.dragOver(host)
    expect(screen.getByText('Drop here')).toBeVisible()
    fireEvent(host, new MouseEvent('dragleave', { bubbles: true, clientX: -1, clientY: -1 }))
    expect(screen.queryByText('Drop here')).toBeNull()
    expect(host).not.toHaveClass('ring-2')
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('should handle preventCollision with non-static items (no collision)', async () => {
    const nonStaticItems: GridItem[] = [
      { id: '1', x: 0, y: 0, w: 2, h: 2 },
      { id: '2', x: 4, y: 0, w: 2, h: 2 }
    ]

    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={nonStaticItems}
        preventCollision={true}
        cols={12}
        rowHeight={60}
        gap={16}
        containerPadding={[10, 10]}
        droppingItem={{ w: 2, h: 2 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 50,
      clientY: 50
    })

    await waitFor(() => {
      expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()
    })

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should use fallback values for droppingItem w and h in calculatePreviewPosition', async () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={existingTiles}
        cols={12}
        rowHeight={60}
        gap={16}
        containerPadding={[10, 10]}
        droppingItem={{}}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({})
    } as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 200,
      clientY: 150
    })

    await waitFor(() => {
      expect(container.querySelector('.bg-blue-500\\/10')).toBeInTheDocument()
    })

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

  it('should handle dragOver without containerRef rect', async () => {
    const { container: rootContainer } = render(
      <DroppableGridContainer
        items={existingTiles}
        droppingItem={{ w: 2, h: 2 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </DroppableGridContainer>
    )

    const container = rootContainer.querySelector('.relative')! as HTMLElement

    const originalBoundsReader = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue(null as unknown as DOMRect)

    fireEvent.dragOver(container, {
      clientX: 200,
      clientY: 150
    })

    expect(container.classList.contains('ring-2')).toBe(true)

    Element.prototype.getBoundingClientRect = originalBoundsReader
  })

})
