import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { GridContainer } from '../GridContainer'

describe('GridContainer / cancel-on-unmount', () => {
  it('should handle null containerRef during drag move', () => {
    const onDrag = vi.fn()
    const onDragStart = vi.fn()
    const { getByText, unmount } = render(
      <GridContainer
        items={[{ id: '1', x: 0, y: 0, w: 2, h: 2 }]}
        onDrag={onDrag}
        onDragStart={onDragStart}
      >
        {item => <div>{item.id}</div>}
      </GridContainer>
    )
    fireEvent.mouseDown(getByText('1'), { button: 0, clientX: 0, clientY: 0 })
    expect(onDragStart).toHaveBeenCalledOnce()
    unmount()
    fireEvent.mouseMove(document, { clientX: 100, clientY: 100 })
    fireEvent.mouseUp(document)
    expect(onDrag).not.toHaveBeenCalled()
  })
})
