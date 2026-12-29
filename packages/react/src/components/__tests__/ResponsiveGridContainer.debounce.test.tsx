import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import type { BreakpointLayouts } from '../../types'

vi.useFakeTimers()

describe('ResponsiveGridContainer debounce functionality', () => {
  const layouts: BreakpointLayouts = {
    lg: [{ id: '1', x: 0, y: 0, w: 3, h: 2 }],
    md: [{ id: '1', x: 0, y: 0, w: 5, h: 2 }],
    sm: [{ id: '1', x: 0, y: 0, w: 6, h: 2 }],
  }

  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1400
    })
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  it('should debounce resize events', () => {
    const onBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        onBreakpointChange={onBreakpointChange}
        rowHeight={100}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(onBreakpointChange.mock.calls).toEqual([['lg', 12]])
    onBreakpointChange.mockClear()

    act(() => {
      Object.defineProperty(window, 'innerWidth', { value: 800 })
      window.dispatchEvent(new Event('resize'))

      Object.defineProperty(window, 'innerWidth', { value: 600 })
      window.dispatchEvent(new Event('resize'))

      Object.defineProperty(window, 'innerWidth', { value: 500 })
      window.dispatchEvent(new Event('resize'))
    })

    expect(onBreakpointChange).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(150)
    })

    expect(onBreakpointChange).toHaveBeenCalledTimes(1)
    expect(onBreakpointChange).toHaveBeenCalledWith('xs', 4)
  })

  it('should clear timeout on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout')

    const { unmount } = render(
      <ResponsiveGridContainer
        layouts={layouts}
        rowHeight={100}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    act(() => {
      Object.defineProperty(window, 'innerWidth', { value: 800 })
      window.dispatchEvent(new Event('resize'))
    })

    unmount()

    expect(clearTimeoutSpy).toHaveBeenCalled()
  })

  it('should handle multiple debounced calls correctly', () => {
    const onBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        onBreakpointChange={onBreakpointChange}
        rowHeight={100}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(onBreakpointChange.mock.calls).toEqual([['lg', 12]])
    onBreakpointChange.mockClear()

    act(() => {
      Object.defineProperty(window, 'innerWidth', { value: 800 })
      window.dispatchEvent(new Event('resize'))
    })

    act(() => {
      vi.advanceTimersByTime(100)
      Object.defineProperty(window, 'innerWidth', { value: 600 })
      window.dispatchEvent(new Event('resize'))
    })

    act(() => {
      vi.advanceTimersByTime(150)
    })

    expect(onBreakpointChange).toHaveBeenCalledTimes(1)
    expect(onBreakpointChange).toHaveBeenCalledWith('xs', 4)
  })

  it('should not add resize listener for ResponsiveGridContainer when width prop is provided', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')
    addEventListenerSpy.mockClear()

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        width={1000}
        rowHeight={100}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    const registeredViewportListeners = addEventListenerSpy.mock.calls.filter(call =>
      call[0] === 'resize' && call[1].name === 'debouncedHandleResize'
    )
    expect(registeredViewportListeners).toHaveLength(0)
  })
})
