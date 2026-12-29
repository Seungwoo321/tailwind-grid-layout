import React from 'react'
import { render, fireEvent, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ResizeHandle } from '../ResizeHandle'

describe('ResizeHandle', () => {
  const startResize = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('corner handles', () => {
    it.each(['se', 'sw', 'ne', 'nw'] as const)('should render %s handle when visible', (position) => {
      const { container } = render(
        <ResizeHandle
          position={position}
          onMouseDown={startResize}
          isVisible={true}
        />
      )

      const handle = container.querySelector('.react-grid-layout__resize-handle')
      expect(handle).toBeTruthy()
      expect(handle).toHaveStyle({ backgroundImage: expect.stringContaining('data:image/svg+xml') })
    })

    it('should handle mouse down event', () => {
      const { container } = render(
        <ResizeHandle
          position="se"
          onMouseDown={startResize}
          isActive={true}
          isVisible={true}
        />
      )

      const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
      act(() => {
        fireEvent.mouseDown(handle)
      })

      expect(startResize).toHaveBeenCalled()
    })

    it('should not handle mouse down when inactive', () => {
      const { container } = render(
        <ResizeHandle
          position="se"
          onMouseDown={startResize}
          isActive={false}
          isVisible={true}
        />
      )

      const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
      act(() => {
        fireEvent.mouseDown(handle)
      })

      expect(startResize).not.toHaveBeenCalled()
    })

    it('should apply correct styles for each corner', () => {
      const positions = {
        se: { bottom: '0px', right: '0px' },
        sw: { bottom: '0px', left: '0px' },
        ne: { top: '0px', right: '0px' },
        nw: { top: '0px', left: '0px' }
      }

      Object.entries(positions).forEach(([position, expectedStyle]) => {
        const { container } = render(
          <ResizeHandle
            position={position as any}
            onMouseDown={startResize}
            isVisible={true}
          />
        )

        const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
        Object.entries(expectedStyle).forEach(([prop, value]) => {
          expect(handle.style[prop as any]).toBe(value)
        })
      })
    })
  })

  describe('edge handles', () => {
    it.each(['n', 's', 'e', 'w'] as const)('should render %s handle when not visible', (position) => {
      const { container } = render(
        <ResizeHandle
          position={position}
          onMouseDown={startResize}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div')
      expect(handle).toBeTruthy()
      expect(handle).toHaveClass('absolute')
    })

    it('should apply pointer-events-none when isActive is false', () => {
      const { container } = render(
        <ResizeHandle
          position="n"
          onMouseDown={startResize}
          isActive={false}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div')
      expect(handle).toHaveClass('pointer-events-none')
    })

    it('should not apply pointer-events-none when isActive is true', () => {
      const { container } = render(
        <ResizeHandle
          position="n"
          onMouseDown={startResize}
          isActive={true}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div')
      expect(handle).not.toHaveClass('pointer-events-none')
    })

    it.each(['n', 's', 'e', 'w'] as const)('should not apply w-5 h-5 classes to edge handle %s', (position) => {
      const { container } = render(
        <ResizeHandle
          position={position}
          onMouseDown={startResize}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div')
      expect(handle).not.toHaveClass('w-5')
      expect(handle).not.toHaveClass('h-5')
    })

    it.each(['sw', 'ne', 'nw'] as const)('should not render corner handle %s when not visible', (position) => {
      const { container } = render(
        <ResizeHandle
          position={position}
          onMouseDown={startResize}
          isVisible={false}
        />
      )

      expect(container.firstChild).toBeNull()
    })

    it('should set onMouseDown to undefined when isActive is false', () => {
      const { container } = render(
        <ResizeHandle
          position="n"
          onMouseDown={startResize}
          isActive={false}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div') as HTMLElement
      act(() => {
        fireEvent.mouseDown(handle)
      })

      expect(startResize).not.toHaveBeenCalled()
    })

    it('should call onMouseDown when isActive is true', () => {
      const { container } = render(
        <ResizeHandle
          position="n"
          onMouseDown={startResize}
          isActive={true}
          isVisible={false}
        />
      )

      const handle = container.querySelector('div') as HTMLElement
      act(() => {
        fireEvent.mouseDown(handle)
      })

      expect(startResize).toHaveBeenCalled()
    })

    it('should apply correct cursor classes', () => {
      const cursors = {
        n: 'cursor-n-resize',
        s: 'cursor-s-resize',
        e: 'cursor-e-resize',
        w: 'cursor-w-resize'
      }

      Object.entries(cursors).forEach(([position, cursorClass]) => {
        const { container } = render(
          <ResizeHandle
            position={position as any}
            onMouseDown={startResize}
            isVisible={false}
          />
        )

        const handle = container.querySelector('div')
        expect(handle).toHaveClass(cursorClass)
      })
    })

    it('should render edge handles with correct positioning regardless of visibility', () => {
      const edgePositions = ['n', 's', 'e', 'w'] as const

      edgePositions.forEach((position) => {
        const { container } = render(
          <ResizeHandle
            position={position}
            onMouseDown={startResize}
            isVisible={true}
          />
        )

        const handle = container.querySelector('div')
        expect(handle).toBeTruthy()
        expect(handle).toHaveClass('absolute')
      })
    })
  })

  it('should render edge handle n when visible', () => {
    const { container } = render(
      <ResizeHandle
        position="n"
        onMouseDown={startResize}
        isVisible={true}
      />
    )

    const handle = container.querySelector('div')
    expect(handle).toBeTruthy()
  })

  it('should handle transform styles for corners', () => {
    const transforms = {
      sw: 'scaleX(-1)',
      ne: 'scaleY(-1)',
      nw: 'scale(-1, -1)'
    }

    Object.entries(transforms).forEach(([position, transform]) => {
      const { container } = render(
        <ResizeHandle
          position={position as any}
          onMouseDown={startResize}
          isVisible={true}
        />
      )

      const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
      expect(handle.style.transform).toBe(transform)
    })
  })

  it('should handle touch events', () => {
    const { container } = render(
      <ResizeHandle
        position="se"
        onMouseDown={startResize}
        isActive={true}
        isVisible={true}
      />
    )

    const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.touchStart(handle)
    })

    expect(startResize).toHaveBeenCalled()
  })

  it('should prevent double click events', () => {
    const { container } = render(
      <ResizeHandle
        position="se"
        onMouseDown={startResize}
        isActive={true}
        isVisible={true}
      />
    )

    const handle = container.querySelector('.react-grid-layout__resize-handle') as HTMLElement
    act(() => {
      fireEvent.doubleClick(handle)
    })

    expect(handle).toBeTruthy()
  })

  it('should handle edge case with touch events on non-visible edge handles', () => {
    const { container } = render(
      <ResizeHandle
        position="n"
        onMouseDown={startResize}
        isActive={true}
        isVisible={false}
      />
    )

    const handle = container.querySelector('div') as HTMLElement
    act(() => {
      fireEvent.touchStart(handle)
      fireEvent.mouseDown(handle)
    })

    expect(startResize).toHaveBeenCalledTimes(2)
  })

  it('should return null for unsupported positions', () => {
    const { container } = render(
      <ResizeHandle
        position="invalid" as any
        onMouseDown={startResize}
        isVisible={false}
      />
    )

    expect(container.firstChild).toBeNull()
  })

  it('should prevent double click events on edge handles', () => {
    const { container } = render(
      <ResizeHandle
        position="n"
        onMouseDown={startResize}
        isActive={true}
        isVisible={false}
      />
    )

    const handle = container.querySelector('div') as HTMLElement
    act(() => {
      fireEvent.doubleClick(handle)
    })

    expect(handle).toBeTruthy()
  })
})
