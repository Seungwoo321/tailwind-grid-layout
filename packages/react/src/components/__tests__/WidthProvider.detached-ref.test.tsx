import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import React, { useRef } from 'react'
import { WidthProvider } from '../WidthProvider'

describe('WidthProvider / detached-ref', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should ignore callbacks when element is null in handleResize', () => {
    const TestComponent = React.forwardRef<HTMLDivElement, { width?: number }>((props, ref) => {
      const divRef = useRef<HTMLDivElement>(null)
      React.useImperativeHandle(ref, () => divRef.current!, [])
      return <div ref={divRef}>Width: {props.width}</div>
    })

    const WrappedComponent = WidthProvider(TestComponent)

    let resizeHandler: (() => void) | null = null

    const originalAddEventListener = window.addEventListener
    const originalRemoveEventListener = window.removeEventListener

    window.addEventListener = vi.fn((event: string, handler: any) => {
      if (event === 'resize') {
        resizeHandler = handler
      }
      return originalAddEventListener.call(window, event, handler)
    })

    window.removeEventListener = vi.fn(originalRemoveEventListener.bind(window))

    const { unmount } = render(<WrappedComponent />)

    expect(resizeHandler).toBeTruthy()

    unmount()

    act(() => {
      if (resizeHandler) {
        resizeHandler()
      }
    })

    expect(window.removeEventListener).toHaveBeenCalledWith('resize', resizeHandler)

    window.addEventListener = originalAddEventListener
    window.removeEventListener = originalRemoveEventListener
  })

  it('should ignore callbacks when ResizeObserver callback is called after unmount', () => {
    const TestComponent = React.forwardRef<HTMLDivElement, { width?: number }>((props, ref) => {
      const divRef = useRef<HTMLDivElement>(null)
      React.useImperativeHandle(ref, () => divRef.current!, [])
      return <div ref={divRef}>Width: {props.width}</div>
    })

    const WrappedComponent = WidthProvider(TestComponent)

    let resizeObserverCallback: ResizeObserverCallback | null = null
    const mockDisconnect = vi.fn()

    const MockResizeObserver = vi.fn((callback: ResizeObserverCallback) => {
      resizeObserverCallback = callback
      return {
        observe: vi.fn(),
        disconnect: mockDisconnect,
        unobserve: vi.fn()
      }
    })

    const originalResizeObserver = global.ResizeObserver
    global.ResizeObserver = MockResizeObserver as any

    const { unmount } = render(<WrappedComponent />)

    expect(MockResizeObserver).toHaveBeenCalled()
    expect(resizeObserverCallback).toBeTruthy()

    unmount()

    act(() => {
      if (resizeObserverCallback) {
        resizeObserverCallback([], {} as ResizeObserver)
      }
    })

    expect(mockDisconnect).toHaveBeenCalled()

    global.ResizeObserver = originalResizeObserver
  })
})
