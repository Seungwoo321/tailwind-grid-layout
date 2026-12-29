import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import { DroppableGridContainer } from '../DroppableGridContainer'
import type { GridItem } from '../../types'

describe('DroppableGridContainer - isExternalDragging integration', () => {
  const existingTiles: GridItem[] = [
    { id: '1', x: 0, y: 0, w: 2, h: 2 },
    { id: '2', x: 2, y: 0, w: 2, h: 2 }
  ]

  const droppingItem = { w: 3, h: 2 }

  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
      }
    })

    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 800, bottom: 400,
      width: 800, height: 400, x: 0, y: 0, toJSON: () => {}
    })
  })

  it('should not show dropping preview initially', () => {
    render(
      <DroppableGridContainer
        items={existingTiles}
        droppingItem={droppingItem}
      >
        {(item) => <div>{item.id}</div>}
      </DroppableGridContainer>
    )

    expect(screen.queryByText('Drop here')).not.toBeInTheDocument()
  })

  it.each([
    { maxRows: 1 },
    { preventCollision: true },
    { items: [{ ...existingTiles[0], static: true }] }
  ])('flags a drop blocked by %o', constraints => {
    const { container } = render(
      <DroppableGridContainer items={existingTiles} {...constraints}>
        {item => item.id}
      </DroppableGridContainer>
    )
    fireEvent.dragOver(container.firstElementChild!, { clientX: 20, clientY: 20 })
    expect(screen.getByText('Invalid position')).toBeVisible()
  })

  function setupDrop(autoSize = true) {
    const onDrop = vi.fn()
    const { container } = render(
      <DroppableGridContainer items={existingTiles} droppingItem={droppingItem} autoSize={autoSize}
        style={autoSize ? undefined : { height: '500px' }} onDrop={onDrop}>
        {item => item.id}
      </DroppableGridContainer>
    )
    const wrapper = container.firstElementChild!
    const send = (type: string, x = 120) => {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 200 })
      Object.defineProperty(event, 'dataTransfer', { value: { getData: () => JSON.stringify({ id: 'new-item', custom: 'data' }) } })
      fireEvent(wrapper, event)
    }
    send('dragover')
    return { send, onDrop }
  }

  it.each([true, false])('renders a preview with autoSize %s', autoSize => {
    setupDrop(autoSize)
    expect(screen.getByText('Drop here')).toBeInTheDocument()
  })

  it('keeps the preview across children and clears it outside the grid', () => {
    const { send } = setupDrop()
    send('dragleave')
    expect(screen.getByText('Drop here')).toBeInTheDocument()
    send('dragleave', 801)
    expect(screen.queryByText('Drop here')).toBeNull()
  })

  it('clears the preview and emits one item with its metadata', () => {
    const { send, onDrop } = setupDrop()
    expect(screen.getByText('Drop here')).toBeInTheDocument()
    send('drop')
    expect(screen.queryByText('Drop here')).toBeNull()
    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ id: 'new-item', w: 3, h: 2, custom: 'data' }))
  })

  it('uses the preview cell on drop and stays cleared after rapid dragovers', () => {
    vi.useFakeTimers()
    try {
      const onDrop = vi.fn()
      const { container } = render(
        <DroppableGridContainer items={[]} cols={8} gap={0} margin={[0, 20]}
          containerPadding={[40, 30]} onDrop={onDrop}>
          {item => item.id}
        </DroppableGridContainer>
      )
      const wrapper = container.firstElementChild!
      vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 400))
      const send = (type: string) => {
        const event = new MouseEvent(type, { bubbles: true, clientX: 110, clientY: 90 })
        Object.defineProperty(event, 'dataTransfer', { value: { getData: () => '{"id":"new","x":99,"y":99,"w":50,"h":50}' } })
        fireEvent(wrapper, event)
      }
      send('dragover')
      send('dragover')
      expect(screen.getByText('Drop here').parentElement).toHaveStyle({ left: '40px', top: '30px' })
      send('drop')
      expect(onDrop).toHaveBeenCalledWith({ id: 'new', x: 0, y: 0, w: 2, h: 2 })
      act(() => { vi.advanceTimersByTime(20) })
      expect(screen.queryByText('Drop here')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
